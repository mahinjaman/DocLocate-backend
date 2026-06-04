import express, { type Application } from 'express';
import cors, { type CorsOptions } from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { config, isProduction } from './config/env';
import { apiRouter } from './routes';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';

/**
 * Builds and configures the Express application.
 * Kept separate from `server.ts` so it can be imported by tests
 * without binding to a port.
 */
export function createApp(): Application {
  const app = express();

  // Security & platform hardening.
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(compression());

  // CORS — reflect only explicitly allowed origins.
  const corsOptions: CorsOptions = {
    origin(origin, callback) {
      if (!origin || config.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origin not allowed by CORS: ${origin}`));
    },
    credentials: true,
  };
  app.use(cors(corsOptions));

  // Body parsing.
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Request logging.
  app.use(morgan(isProduction ? 'combined' : 'dev'));

  // Basic abuse protection on the API surface.
  app.use(
    config.apiPrefix,
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 600,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
    }),
  );

  // Mount the versioned API.
  app.use(config.apiPrefix, apiRouter);

  // 404 + centralized error handling (must be last).
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
