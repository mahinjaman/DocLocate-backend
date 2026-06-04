import type { NextFunction, Request, Response } from 'express';
import { Error as MongooseError } from 'mongoose';
import { ApiError } from '../utils/ApiError';
import { logger } from '../utils/logger';
import { isProduction } from '../config/env';

/**
 * Terminal 404 handler for unmatched routes.
 */
export function notFoundHandler(req: Request, _res: Response, next: NextFunction): void {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

interface ErrorBody {
  success: false;
  message: string;
  details?: unknown;
  stack?: string;
}

/**
 * Centralized error-handling middleware.
 * Normalizes known error shapes (Zod, Mongoose, ApiError) into a single
 * envelope and hides internal details in production.
 */
export function errorHandler(
  error: unknown,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction,
): void {
  let statusCode = 500;
  let message = 'Internal server error';
  let details: unknown;

  if (error instanceof ApiError) {
    statusCode = error.statusCode;
    message = error.message;
    details = error.details;
  } else if (error instanceof MongooseError.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    details = Object.values(error.errors).map((e) => e.message);
  } else if (error instanceof MongooseError.CastError) {
    statusCode = 400;
    message = `Invalid value for field "${error.path}"`;
  } else if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: number }).code === 11000
  ) {
    statusCode = 409;
    message = 'Duplicate key: a record with this value already exists';
  } else if (error instanceof Error) {
    message = error.message;
  }

  if (statusCode >= 500) {
    logger.error('Unhandled request error', error);
  }

  const body: ErrorBody = { success: false, message };
  if (details !== undefined) {
    body.details = details;
  }
  if (!isProduction && error instanceof Error) {
    body.stack = error.stack;
  }

  res.status(statusCode).json(body);
}
