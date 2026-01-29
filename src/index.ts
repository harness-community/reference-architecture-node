import { createApp } from './app';
import config from './config';
import { logger } from './middleware/logger';

const app = createApp();

const server = app.listen(config.port, () => {
  logger.info(
    {
      port: config.port,
      env: config.nodeEnv,
      apiVersion: config.apiVersion,
    },
    'Server started successfully'
  );
});

const gracefulShutdown = (signal: string) => {
  logger.info({ signal }, 'Received shutdown signal');

  server.close(() => {
    logger.info('Server closed successfully');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason: Error) => {
  logger.error({ err: reason }, 'Unhandled rejection');
  throw reason;
});

process.on('uncaughtException', (error: Error) => {
  logger.error({ err: error }, 'Uncaught exception');
  process.exit(1);
});
