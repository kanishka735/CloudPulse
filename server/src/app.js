import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import dotenv from 'dotenv';

import healthRoutes from './routes/healthRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please try again later.' },
});

const frontendOrigin = process.env.FRONTEND_ORIGIN?.trim() || 'http://localhost:5173';
const allowedOrigins = process.env.NODE_ENV === 'production'
  ? [frontendOrigin]
  : [...new Set([frontendOrigin, 'http://localhost:5173', 'http://127.0.0.1:5173'])];

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '1mb' }));
app.use('/api/v1', apiLimiter);
app.use('/api/v1', healthRoutes);
app.use('/api/v1/incidents', incidentRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use(notFound);
app.use(errorHandler);

export default app;
