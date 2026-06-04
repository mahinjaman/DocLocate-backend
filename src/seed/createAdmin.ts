import { connectDatabase, disconnectDatabase } from '../config/database';
import { config } from '../config/env';
import { User, hashPassword } from '../models/User';
import { logger } from '../utils/logger';

/**
 * Idempotently creates (or resets) the admin account from the
 * ADMIN_EMAIL / ADMIN_PASSWORD environment variables. Unlike `seed.ts`,
 * this touches ONLY the users collection — clinics and categories are
 * left untouched.
 *
 *   npx ts-node src/seed/createAdmin.ts
 */
async function createAdmin(): Promise<void> {
  await connectDatabase();

  const email = config.adminEmail.toLowerCase().trim();
  const passwordHash = await hashPassword(config.adminPassword);

  const existing = await User.findOne({ email });

  if (existing) {
    existing.passwordHash = passwordHash;
    existing.role = 'admin';
    await existing.save();
    logger.info(`Admin user already existed — password reset for: ${email}`);
  } else {
    await User.create({
      email,
      name: 'Platform Administrator',
      role: 'admin',
      passwordHash,
    });
    logger.info(`Admin user created: ${email}`);
  }

  const total = await User.countDocuments();
  logger.info(`Total users in database: ${total}`);

  await disconnectDatabase();
  process.exit(0);
}

createAdmin().catch((error) => {
  logger.error('Admin creation failed', error);
  process.exit(1);
});
