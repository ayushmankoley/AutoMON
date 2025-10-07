import * as cron from 'node-cron';
import { gql } from '@apollo/client';
import { ethers } from 'ethers';
import { logger } from './utils/logger';
import { EnvioClient } from './envioClient';

const ACTIVE_DCA_STRATEGIES_QUERY = gql`
  query GetActiveDCAStrategies {
    DCAStrategy(where: { isActive: { _eq: true } }) {
      id
      user
      sourceToken
      targetToken
      amount
      frequency
      lastExecuted
    }
  }
`;

export class DCAExecutor {
  private envioClient: EnvioClient;
  private provider: ethers.JsonRpcProvider;
  private signer: ethers.Signer;
  private cronJob: cron.ScheduledTask | null = null;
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
      logger.warn('DCAExecutor is already running');
      return;
    }

    this.isRunning = true;
    logger.info('Starting DCAExecutor...');

    try {
      // Run DCA check every minute
      this.cronJob = cron.schedule('* * * * *', async () => {
        try {
          await this.checkAndExecuteDCAs();
        } catch (error) {
          logger.error('Error in DCA execution cycle:', error);
        }
      });

      logger.info('DCAExecutor started successfully');
    } catch (error) {
      this.isRunning = false;
      logger.error('Failed to start DCAExecutor:', error);
      throw error;
    }
  }

  async stop(): Promise<void> {
    if (this.cronJob) {
      this.cronJob.stop();
      this.cronJob = null;
    }
    this.isRunning = false;
    logger.info('DCAExecutor stopped');
  }

  private async checkAndExecuteDCAs(): Promise<void> {
    try {
      // Get all active DCA strategies
      const strategies = await this.envioClient.query(ACTIVE_DCA_STRATEGIES_QUERY);
      const currentTime = Math.floor(Date.now() / 1000);

      logger.debug(`Checking ${strategies.DCAStrategy.length} DCA strategies`);

      for (const strategy of strategies.DCAStrategy) {
        await this.evaluateDCAStrategy(strategy, currentTime);
      }

    } catch (error) {
      logger.error('Error checking DCA strategies:', error);
    }
  }

  private async evaluateDCAStrategy(strategy: any, currentTime: number): Promise<void> {
    try {
      const lastExecuted = parseInt(strategy.lastExecuted) || 0;
      const frequency = parseInt(strategy.frequency);
      const nextExecutionTime = lastExecuted + frequency;

      // Check if it's time to execute
      if (currentTime < nextExecutionTime) {
        return;
      }

      logger.info(`Executing DCA for user ${strategy.user}: ${strategy.amount} ${strategy.sourceToken} -> ${strategy.targetToken}`);

      // Execute DCA trade
      await this.executeDCATrade(strategy);

    } catch (error) {
      logger.error(`Error evaluating DCA strategy ${strategy.id}:`, error);
    }
  }

  private async executeDCATrade(strategy: any): Promise<void> {
    try {
      // Create delegation proof (simplified)
      const delegation = this.createDelegationProof(strategy.user);

      // Get executor contract
      const executorAddress = process.env.EXECUTOR_CONTRACT_ADDRESS;
      if (!executorAddress) {
        throw new Error('EXECUTOR_CONTRACT_ADDRESS environment variable is required');
      }

      // Call executeDCA on the executor contract
      const tx = await this.signer.sendTransaction({
        to: executorAddress,
        data: this.encodeExecuteDCACall(strategy.user, delegation),
        gasLimit: 500000
      });

      await tx.wait();
      logger.info(`DCA trade executed for user ${strategy.user}: ${tx.hash}`);

    } catch (error) {
      logger.error(`Failed to execute DCA trade for user ${strategy.user}:`, error);
    }
  }

  private createDelegationProof(userAddress: string): string {
    // Simplified delegation creation - in production use MetaMask delegation framework
    const message = ethers.solidityPacked(
      ['address', 'string', 'uint256'],
      [userAddress, 'dca', Math.floor(Date.now() / (1000 * 60 * 60 * 24))]
    );
    return ethers.keccak256(message);
  }

  private encodeExecuteDCACall(user: string, delegation: string): string {
    // Simplified encoding - in production use proper contract interface
    const iface = new ethers.Interface([
      'function executeDCA(address user, bytes calldata delegation)'
    ]);

    return iface.encodeFunctionData('executeDCA', [user, delegation]);
  }
}
