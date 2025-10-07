import {
  Pool,
  Token,
  SniperStrategy,
  SniperExecution,
  DCAStrategy,
  DCAExecution,
  User,
} from "../generated/src/Types.gen";

export const GLOBAL_EVENTS_SUMMARY_KEY = "GlobalEventsSummary";

// Uniswap V3 Factory events
export async function handlePoolCreated(event: PoolCreated): Promise<void> {
  // Create Pool entity
  const pool = new Pool({
    id: event.params.pool.toLowerCase(),
    address: event.params.pool.toLowerCase(),
    token0: event.params.token0.toLowerCase(),
    token1: event.params.token1.toLowerCase(),
    fee: BigInt(event.params.fee),
    tickSpacing: event.params.tickSpacing,
    createdAt: BigInt(event.blockTimestamp),
    liquidity: 0n,
    volumeUSD: 0.0,
  });
  await pool.save();

  // Create or update Token entities
  await createTokenIfNotExists(event.params.token0);
  await createTokenIfNotExists(event.params.token1);
}

// AutoMON Registry events
export async function handleSniperArmed(event: SniperArmed): Promise<void> {
  const userAddress = event.params.user.toLowerCase();

  // Create SniperStrategy entity
  const strategy = new SniperStrategy({
    id: `${userAddress}-sniper`,
    user: userAddress,
    minLiquidity: BigInt(event.params.minLiquidity),
    pairedAsset: event.params.pairedAsset.toLowerCase(),
    investmentAmount: BigInt(event.params.investmentAmount),
    maxPoolsPerDay: event.params.maxPoolsPerDay,
    isActive: true,
    armedAt: BigInt(event.blockTimestamp),
  });
  await strategy.save();

  // Create or update User entity
  await createUserIfNotExists(userAddress);
}

export async function handleSniperRevoked(event: SniperRevoked): Promise<void> {
  const userAddress = event.params.user.toLowerCase();
  const strategyId = `${userAddress}-sniper`;

  const strategy = await SniperStrategy.load(strategyId);
  if (strategy) {
    strategy.isActive = false;
    await strategy.save();
  }
}

export async function handleDCAArmed(event: DCAArmed): Promise<void> {
  const userAddress = event.params.user.toLowerCase();

  // Create DCAStrategy entity
  const strategy = new DCAStrategy({
    id: `${userAddress}-dca`,
    user: userAddress,
    sourceToken: event.params.sourceToken.toLowerCase(),
    targetToken: event.params.targetToken.toLowerCase(),
    amount: BigInt(event.params.amount),
    frequency: BigInt(event.params.frequency),
    isActive: true,
    armedAt: BigInt(event.blockTimestamp),
  });
  await strategy.save();

  // Create or update User entity
  await createUserIfNotExists(userAddress);

  // Create or update Token entities
  await createTokenIfNotExists(event.params.sourceToken);
  await createTokenIfNotExists(event.params.targetToken);
}

export async function handleDCARevoked(event: DCARevoked): Promise<void> {
  const userAddress = event.params.user.toLowerCase();
  const strategyId = `${userAddress}-dca`;

  const strategy = await DCAStrategy.load(strategyId);
  if (strategy) {
    strategy.isActive = false;
    await strategy.save();
  }
}

// AutoMON Executor events
export async function handleSniperExecuted(event: SniperExecuted): Promise<void> {
  const userAddress = event.params.user.toLowerCase();
  const strategyId = `${userAddress}-sniper`;
  const executionId = `${event.transactionHash}-${event.logIndex}`;

  // Create SniperExecution entity
  const execution = new SniperExecution({
    id: executionId,
    strategy: strategyId,
    user: userAddress,
    pool: event.params.pool.toLowerCase(),
    amountIn: BigInt(event.params.amountIn),
    amountOut: BigInt(event.params.amountOut),
    executedAt: BigInt(event.blockTimestamp),
    txHash: event.transactionHash,
    gasUsed: BigInt(event.transactionGasUsed),
    gasPrice: BigInt(event.transactionGasPrice),
  });
  await execution.save();

  // Update User statistics
  const user = await User.load(userAddress);
  if (user) {
    user.totalSniped += 1n;
    user.totalInvested += parseFloat(event.params.amountIn.toString()) / 1e18;
    await user.save();
  }
}

export async function handleDCAExecuted(event: DCAExecuted): Promise<void> {
  const userAddress = event.params.user.toLowerCase();
  const strategyId = `${userAddress}-dca`;
  const executionId = `${event.transactionHash}-${event.logIndex}`;

  // Create DCAExecution entity
  const execution = new DCAExecution({
    id: executionId,
    strategy: strategyId,
    user: userAddress,
    amountIn: BigInt(event.params.amountIn),
    amountOut: BigInt(event.params.amountOut),
    executedAt: BigInt(event.blockTimestamp),
    txHash: event.transactionHash,
    gasUsed: BigInt(event.transactionGasUsed),
    gasPrice: BigInt(event.transactionGasPrice),
  });
  await execution.save();

  // Update User statistics
  const user = await User.load(userAddress);
  if (user) {
    user.totalDCATrades += 1;
    user.totalDCAVolume += parseFloat(event.params.amountIn.toString()) / 1e18;
    await user.save();
  }
}

// Helper functions
async function createTokenIfNotExists(tokenAddress: string): Promise<void> {
  const address = tokenAddress.toLowerCase();
  const existingToken = await Token.load(address);

  if (!existingToken) {
    // For now, create basic token entity
    // In production, you'd fetch token metadata from the contract
    const token = new Token({
      id: address,
      address: address,
      symbol: "UNKNOWN", // Would be fetched from contract
      name: "Unknown Token", // Would be fetched from contract
      decimals: 18, // Would be fetched from contract
      totalSupply: 0n, // Would be fetched from contract
    });
    await token.save();
  }
}

async function createUserIfNotExists(userAddress: string): Promise<void> {
  const address = userAddress.toLowerCase();
  const existingUser = await User.load(address);

  if (!existingUser) {
    const user = new User({
      id: address,
      address: address,
      totalSniped: 0n,
      totalInvested: 0.0,
      totalDCATrades: 0,
      totalDCAVolume: 0.0,
    });
    await user.save();
  }
}
