import dotenv from 'dotenv';

dotenv.config();

const port = Number.parseInt(process.env.PORT ?? '5000', 10);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer between 1 and 65535.');
}

const mongoUri = process.env.MONGODB_URI?.trim();

if (!mongoUri) {
  throw new Error('MONGODB_URI is required. Copy server/.env.example to server/.env and configure it.');
}

const frontendOrigin = process.env.FRONTEND_ORIGIN?.trim() || 'http://localhost:5173';

export const env = Object.freeze({
  port,
  mongoUri,
  nodeEnv: process.env.NODE_ENV ?? 'development',
  frontendOrigin,
});