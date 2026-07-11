import dotenv from 'dotenv';
import { Pool } from 'pg';
import { createAuthApp } from './app';
import { PgUserRepository } from './repositories/userRepository';

dotenv.config({ override: true });

console.log("DATABASE_URL loaded:", process.env.DATABASE_URL?.includes("neon.tech") ? "NEON OK" : process.env.DATABASE_URL);

const port = Number(process.env.PORT || 4001);
const databaseUrl = process.env.DATABASE_URL;
const jwtSecret = process.env.JWT_SECRET || 'campus-dev-secret';

if (!databaseUrl) {
  throw new Error('DATABASE_URL belum diatur');
}

async function bootstrap() {
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const repo = new PgUserRepository(pool);
  await repo.init();

  const app = createAuthApp(repo, jwtSecret);
  app.listen(port, () => {
    console.log(`auth-service berjalan pada port ${port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Gagal menjalankan auth-service', error);
  process.exit(1);
});
