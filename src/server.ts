import type { Server } from 'http';
import { createApp } from './app';
import { config } from './config/env';
import { connectDatabase, disconnectDatabase } from './config/database';
import { logger } from './utils/logger';

/**
 * Application bootstrap: connect to MongoDB, start the HTTP server,
 * and wire up graceful shutdown on termination signals.
 */
async function bootstrap(): Promise<void> {
  await connectDatabase();

  const app = createApp();
  const server: Server = app.listen(config.port, () => {
    logger.info(`API listening on http://localhost:${config.port}${config.apiPrefix}`);
    logger.info(`Environment: ${config.nodeEnv}`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    logger.warn(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });

    // Force-exit if cleanup hangs.
    setTimeout(() => process.exit(1), 10_000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', reason);
  });
}

bootstrap().catch((error) => {
  logger.error('Fatal error during startup', error);
  process.exit(1);
});
