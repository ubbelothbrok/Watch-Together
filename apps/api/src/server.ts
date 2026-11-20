import { createServer } from 'http';
import { createApp } from './app.js';
import { env, logger } from './config/index.js';
import { connectDatabase, disconnectDatabase } from './infrastructure/database.js';
import { connectRedis, disconnectRedis } from './infrastructure/redis.js';
import { initializeSocketIO } from './sockets/index.js';

async function main(): Promise<void> {
  logger.info('🚀 Starting WatchTogether API server…');

  // Connect infrastructure
  await connectDatabase();
  await connectRedis();

  // Create Express app and HTTP server
  const app = createApp();
  const httpServer = createServer(app);

  // Attach Socket.IO
  const io = initializeSocketIO(httpServer);

  // Start listening
  httpServer.listen(env.API_PORT, env.API_HOST, () => {
    logger.info(
      `✅ API server listening on http://${env.API_HOST}:${env.API_PORT} [${env.NODE_ENV}]`,
    );
  });

  // ---------------------------------------------------------------------------
  // Graceful Shutdown
  // ---------------------------------------------------------------------------
  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`${signal} received – shutting down gracefully…`);
    io.close(async () => {
      httpServer.close(async () => {
        await disconnectRedis();
        await disconnectDatabase();
        logger.info('Server shut down');
        process.exit(0);
      });
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10_000);
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
