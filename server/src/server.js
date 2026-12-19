import app from './app.js';
import { env } from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';

let server;
let isShuttingDown = false;
let retryTimer;

async function connectWithRetry() {
  if (isShuttingDown) return;
  try {
    await connectDatabase(env.mongoUri);
  } catch (error) {
    console.error(error.message);
    retryTimer = setTimeout(connectWithRetry, 10_000);
  }
}

async function shutdown(signal) {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.info(`${signal} received; shutting down CloudPulse API.`);
  clearTimeout(retryTimer);

  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }

  try {
    await disconnectDatabase();
  } catch (error) {
    console.error('Error while closing MongoDB connection:', error);
    process.exitCode = 1;
  }
}

try {
  server = app.listen(env.port, () => {
    console.info(`CloudPulse API listening on http://localhost:${env.port}`);
  });
  void connectWithRetry();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
