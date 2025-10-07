import { SniperListener } from './sniperListener';
import { DCAExecutor } from './dcaExecutor';
import { logger } from './utils/logger';

async function main() {
  logger.info('Starting AutoMON Keeper service...');

  try {
    // Start the sniper listener
    const sniperListener = new SniperListener();
    await sniperListener.start();

    // Start the DCA executor
    const dcaExecutor = new DCAExecutor();
    await dcaExecutor.start();

    logger.info('AutoMON Keeper service started successfully');

    // Graceful shutdown
    process.on('SIGINT', async () => {
      logger.info('Shutting down AutoMON Keeper service...');
      await sniperListener.stop();
      await dcaExecutor.stop();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('Shutting down AutoMON Keeper service...');
      await sniperListener.stop();
      await dcaExecutor.stop();
      process.exit(0);
    });

  } catch (error) {
    logger.error('Failed to start AutoMON Keeper service:', error);
    process.exit(1);
  }
}

main().catch((error) => {
  logger.error('Unhandled error in main:', error);
  process.exit(1);
});
