import { loadEnvironment } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';

let httpServer = null;
let isShuttingDown = false;

async function shutdown(signal, exitCode = 0) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`\n[PennyWise Server] Received ${signal}. Starting graceful shutdown...`);

  const forceExitTimer = setTimeout(() => {
    console.error('[PennyWise Server] Graceful shutdown timed out. Forcing exit.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    if (httpServer) {
      await new Promise((resolve, reject) => {
        httpServer.close((err) => (err ? reject(err) : resolve()));
      });
      console.log('[PennyWise Server] HTTP server closed.');
    }

    await disconnectDatabase();
    clearTimeout(forceExitTimer);
    process.exit(exitCode);
  } catch (err) {
    console.error(`[PennyWise Server] Shutdown error: ${err.message}`);
    clearTimeout(forceExitTimer);
    process.exit(1);
  }
}

async function startServer() {
  let config;
  try {
    config = loadEnvironment();
  } catch (err) {
    console.error(`[PennyWise Server] Startup configuration error:\n${err.message}`);
    process.exit(1);
  }

  try {
    await connectDatabase(config.mongodbUri);

    const app = createApp(config);
    httpServer = app.listen(config.port, () => {
      console.log(
        `[PennyWise Server] Listening on port ${config.port} (${config.nodeEnv} mode).`
      );
      console.log(
        `[PennyWise Server] Allowed CORS origin(s): ${config.clientUrls.join(', ')}`
      );
    });
  } catch (err) {
    console.error(`[PennyWise Server] Failed to initialize application: ${err.message}`);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  }
}

process.on('SIGINT', () => shutdown('SIGINT', 0));
process.on('SIGTERM', () => shutdown('SIGTERM', 0));
process.on('unhandledRejection', (reason) => {
  const message = reason instanceof Error ? reason.message : String(reason);
  console.error(`[PennyWise Server] Unhandled promise rejection: ${message}`);
  shutdown('unhandledRejection', 1);
});
process.on('uncaughtException', (err) => {
  console.error(`[PennyWise Server] Uncaught exception: ${err.message}`);
  shutdown('uncaughtException', 1);
});

startServer();
