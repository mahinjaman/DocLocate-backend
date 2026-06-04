import dotenv from 'dotenv';

dotenv.config();

/**
 * Centralized, validated environment configuration.
 * Fails fast on boot if a required variable is missing.
 */
interface AppConfig {
  readonly nodeEnv: 'development' | 'test' | 'production';
  readonly port: number;
  readonly apiPrefix: string;
  readonly mongoUri: string;
  readonly jwtSecret: string;
  readonly jwtExpiresIn: string;
  readonly corsOrigins: string[];
  readonly adminEmail: string;
  readonly adminPassword: string;
}

function requireEnv(key: string): string {
  const value = process.env[key];
  if (!value || value.trim().length === 0) {
    throw new Error(`[config] Missing required environment variable: ${key}`);
  }
  return value;
}

function optionalEnv(key: string, fallback: string): string {
  const value = process.env[key];
  return value && value.trim().length > 0 ? value : fallback;
}

export const config: AppConfig = {
  nodeEnv: (optionalEnv('NODE_ENV', 'development') as AppConfig['nodeEnv']),
  port: Number.parseInt(optionalEnv('PORT', '5100'), 10),
  apiPrefix: optionalEnv('API_PREFIX', '/api/v1'),
  mongoUri: requireEnv('MONGODB_URI'),
  jwtSecret: requireEnv('JWT_SECRET'),
  jwtExpiresIn: optionalEnv('JWT_EXPIRES_IN', '7d'),
  corsOrigins: optionalEnv('CORS_ORIGINS', 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  adminEmail: optionalEnv('ADMIN_EMAIL', 'admin@clinic.local'),
  adminPassword: optionalEnv('ADMIN_PASSWORD', 'ChangeMe123!'),
};

export const isProduction = config.nodeEnv === 'production';
