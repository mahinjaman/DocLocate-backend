import type { VercelRequest, VercelResponse } from '@vercel/node';
import { createApp } from '../src/app';
import { connectDatabase } from '../src/config/database';
import { logger } from '../src/utils/logger';

/**
 * Vercel serverless entry point.
 *
 * Vercel runs the API as serverless functions rather than a long-lived
 * `app.listen()` server, so we export the Express application as a request
 * handler. The MongoDB connection promise is cached on the (warm) instance
 * to avoid reconnecting on every invocation.
 */

// Built once per warm serverless instance.
const app = createApp();

let connectionPromise: Promise<unknown> | null = null;

export default async function handler(req: VercelRequest, res: VercelResponse): Promise<void> {
  try {
    if (!connectionPromise) {
      connectionPromise = connectDatabase();
    }
    await connectionPromise;
  } catch (error) {
    // Reset so the next invocation can retry the connection.
    connectionPromise = null;
    logger.error('Database connection failed', error);
    res.status(500).json({ success: false, message: 'Database connection failed' });
    return;
  }

  // An Express application is itself a valid (req, res) request listener.
  (app as unknown as (req: VercelRequest, res: VercelResponse) => void)(req, res);
}
