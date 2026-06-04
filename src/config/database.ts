import mongoose from 'mongoose';
import { config } from './env';
import { logger } from '../utils/logger';

/**
 * Establishes a singleton Mongoose connection with sensible
 * production defaults and graceful shutdown handling.
 *
 * Safe to call repeatedly (e.g. per serverless invocation): if a connection
 * is already established it returns immediately without reconnecting.
 */
export async function connectDatabase(): Promise<typeof mongoose> {
  // 1 = connected, 2 = connecting — reuse the existing connection.
  if (mongoose.connection.readyState === 1) {
    return mongoose;
  }

  mongoose.set('strictQuery', true);

  mongoose.connection.on('connected', () => {
    logger.info('MongoDB connection established');
  });

  mongoose.connection.on('error', (error) => {
    logger.error('MongoDB connection error', error);
  });

  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB connection lost');
  });

  await mongoose.connect(config.mongoUri, {
    autoIndex: config.nodeEnv !== 'production',
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 20,
  });

  return mongoose;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.connection.close();
  logger.info('MongoDB connection closed');
}
