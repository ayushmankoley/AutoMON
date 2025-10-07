import { ApolloClient, InMemoryCache, gql, ApolloLink } from '@apollo/client';
import { HttpLink } from '@apollo/client/link/http';
import { ethers } from 'ethers';
import { logger } from './utils/logger';
import { EnvioClient } from './envioClient';

const POOL_CREATED_SUBSCRIPTION = gql`
  subscription PoolCreated {
    PoolCreated {
      id
      address
      token0
      token1
      fee
      tickSpacing
      createdAt
    }
  }
`;

const ACTIVE_SNIPER_STRATEGIES_QUERY = gql`
  query GetActiveSniperStrategies {
    SniperStrategy(where: { isActive: { _eq: true } }) {
      id
      user
      minLiquidity
      pairedAsset
      investmentAmount
      maxPoolsPerDay
      isActive
    }
  }
`;

export class SniperListener {
  private envioClient: EnvioClient;
  private provider: ethers.JsonRpcProvider;
  private signer: ethers.Signer;
  private isRunning = false;

  constructor() {
    this.envioClient = new EnvioClient();

    // Initialize Ethereum provider and signer
    const rpcUrl = process.env.MONAD_RPC_URL || 'https://testnet-rpc.monad.xyz';
    this.provider = new ethers.JsonRpcProvider(rpcUrl);

    const privateKey = process.env.KEEPER_PRIVATE_KEY;
    if (!privateKey) {
      throw new Error('KEEPER_PRIVATE_KEY environment variable is required');
    }
    this.signer = new ethers.Wallet(privateKey, this.provider);
  }

  async start(): Promise<void> {
    if (this.isRunning) {
      logger.warn('SniperListener is already running');
      return;
    }

    this.isRunning = true;
    logger.info('Starting SniperListener...');

    try {
      // Subscribe to pool creation events
      const subscription = this.envioClient.subscribe(POOL_CREATED_SUBSCRIPTION, {
        next: async (data: any) => {
          try {
            await this.handlePoolCreated(data.data.PoolCreated);
          } catch (error) {
            logger.error('Error handling pool created event:', error);
          }
        },
        error: (error: any) => {
          logger.error('Subscription error:', error);
        },
        complete: () => {
          logger.info('Subscription completed');
        }
      });

      logger.info('SniperListener started successfully');
    } catch (error) {
      this.isRunning = false;
      logger.error('Failed to start SniperListener:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    this.isRunning = false;
    logger.info('SniperListener stopped');
  }

  private async handlePoolCreated(poolData: any): Promise<void> {
    logger.info(`New pool created: ${poolData.address} (${poolData.token0}/${poolData.token1})`);

    try {
      // Get pool liquidity from Uniswap contract
      const liquidity = await this.getPoolLiquidity(poolData.address);

      // Check if pool meets minimum liquidity requirements
      if (liquidity < 10000n * ethers.parseEther('1')) { // $10k minimum
        logger.debug(`Pool ${poolData.address} has insufficient liquidity: ${liquidity}`);
        return;
      }

      // Get all active sniper strategies
      const strategies = await this.envioClient.query(ACTIVE_SNIPER_STRATEGIES_QUERY);

      // Check each strategy against the new pool
      for (const strategy of strategies.SniperStrategy) {
        await this.evaluateStrategyForPool(strategy, poolData, liquidity);
      }

    } catch (error) {
      logger.error(`Error processing pool ${poolData.address}:`, error);
    }
  }

  private async evaluateStrategyForPool(
    strategy: any,
    poolData: any,
    liquidity: bigint
  ): Promise<void> {
    try {
      // Check minimum liquidity
      if (liquidity < BigInt(strategy.minLiquidity)) {
        return;
      }

      // Check paired asset
      const pairedAsset = strategy.pairedAsset.toLowerCase();
      if (poolData.token0.toLowerCase() !== pairedAsset &&
          poolData.token1.toLowerCase() !== pairedAsset) {
        return;
      }

      // Check if user can execute today
      const canExecute = await this.checkDailyExecutionLimit(strategy.user);
      if (!canExecute) {
        logger.debug(`User ${strategy.user} has reached daily sniper limit`);
        return;
      }

      // Execute sniper trade
      await this.executeSniperTrade(strategy, poolData);

    } catch (error) {
      logger.error(`Error evaluating strategy ${strategy.id} for pool ${poolData.address}:`, error);
    }
  }

  private async checkDailyExecutionLimit(userAddress: string): Promise<boolean> {
    // Query today's executions for the user
    const today = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    const executionsQuery = gql`
      query GetUserExecutionsToday($user: String!, $today: Int!) {
        SniperExecution(
          where: {
            user: { _eq: $user }
            executedAt: { _gte: $today }
          }
        ) {
          id
        }
      }
    `;

    const executions = await this.envioClient.query(executionsQuery, {
      user: userAddress,
      today: today * 24 * 60 * 60 // Convert days to seconds
    });

    // For now, allow up to 3 executions per day
    return executions.SniperExecution.length < 3;
  }

  private async executeSniperTrade(strategy: any, poolData: any): Promise<void> {
    logger.info(`Executing sniper trade for user ${strategy.user} on pool ${poolData.address}`);

    try {
      // Create delegation proof (simplified)
      const delegation = this.createDelegationProof(strategy.user, poolData.address);

      // Get executor contract
      const executorAddress = process.env.EXECUTOR_CONTRACT_ADDRESS;
      if (!executorAddress) {
        throw new Error('EXECUTOR_CONTRACT_ADDRESS environment variable is required');
      }

      // Call executeSniper on the executor contract
      // This is a simplified call - in production you'd use the proper contract interface
      const tx = await this.signer.sendTransaction({
        to: executorAddress,
        data: this.encodeExecuteSniperCall(
          strategy.user,
          poolData.address,
          poolData.token0,
          poolData.token1,
          poolData.fee,
          0, // currentLiquidity - would be fetched
          delegation
        ),
        gasLimit: 500000
      });

      await tx.wait();
      logger.info(`Sniper trade executed: ${tx.hash}`);

    } catch (error) {
      logger.error(`Failed to execute sniper trade for user ${strategy.user}:`, error);
    }
  }

  private async getPoolLiquidity(poolAddress: string): Promise<bigint> {
    // Simplified liquidity fetching - in production use Uniswap V3 Pool contract
    // For now, return a mock value
    return ethers.parseEther('50000'); // $50k mock liquidity
  }

  private createDelegationProof(userAddress: string, poolAddress: string): string {
    // Simplified delegation creation - in production use MetaMask delegation framework
    const message = ethers.solidityPacked(
      ['address', 'address', 'uint256'],
      [userAddress, poolAddress, Math.floor(Date.now() / (1000 * 60 * 60 * 24))]
    );
    return ethers.keccak256(message);
  }

  private encodeExecuteSniperCall(
    user: string,
    pool: string,
    token0: string,
    token1: string,
    fee: number,
    currentLiquidity: number,
    delegation: string
  ): string {
    // Simplified encoding - in production use proper contract interface
    const iface = new ethers.Interface([
      'function executeSniper(address user, address pool, address token0, address token1, uint24 fee, uint128 currentLiquidity, bytes calldata delegation)'
    ]);

    return iface.encodeFunctionData('executeSniper', [
      user, pool, token0, token1, fee, currentLiquidity, delegation
    ]);
  }
}
