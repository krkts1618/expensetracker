import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import {
  createApiRateLimiter,
  createAuthRateLimiter,
} from './middleware/rateLimiter.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { notFoundMiddleware } from './middleware/notFoundMiddleware.js';
import { createErrorMiddleware } from './middleware/errorMiddleware.js';
import { createApiRouter } from './routes/index.js';
import { ApiError } from './utils/ApiError.js';

/**
 * Configures and returns the Express application without binding a port.
 * Keeping app construction separate from server startup enables clean testing.
 */
export function createApp(config) {
  const app = express();

  app.disable('x-powered-by');
  if (config.isProduction) {
    // Trust first reverse-proxy hop (Render, Railway, Fly) so rate limiting uses client IP
    app.set('trust proxy', 1);
  }
  app.use(helmet());

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          return callback(null, true);
        }
        if (config.clientUrls.includes(origin)) {
          return callback(null, true);
        }
        return callback(new ApiError(403, 'Origin is not permitted by CORS policy.'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      exposedHeaders: ['Content-Disposition'],
    })
  );

  if (config.nodeEnv !== 'test') {
    app.use(morgan(config.isProduction ? 'combined' : 'dev'));
  }

  app.use(express.json({ limit: config.jsonBodyLimit }));
  app.use(express.urlencoded({ extended: false, limit: config.jsonBodyLimit }));

  const apiRateLimiter = createApiRateLimiter({
    windowMs: config.rateLimitWindowMs,
    max: config.rateLimitMax,
  });

  const authRateLimiter = createAuthRateLimiter({
    windowMs: config.authRateLimitWindowMs ?? 900000,
    max: config.authRateLimitMax ?? 10,
  });

  const writeRateLimiter = createApiRateLimiter({
    windowMs: config.rateLimitWindowMs,
    max: Math.min(config.rateLimitMax, 40),
  });

  const requireAuth = createAuthMiddleware({ jwtSecret: config.jwtSecret });

  app.use('/api', apiRateLimiter);
  app.use(
    '/api',
    createApiRouter({
      config,
      requireAuth,
      authRateLimiter,
      writeRateLimiter,
    })
  );

  app.use(notFoundMiddleware);
  app.use(createErrorMiddleware({ isProduction: config.isProduction }));

  return app;
}
