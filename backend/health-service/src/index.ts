import dotenv from 'dotenv';
import { Pool } from 'pg';
import { createHealthApp } from './app';
import { RabbitEventPublisher } from './publisher/rabbitPublisher';
import { ActiveMqEventPublisher } from './publisher/activemqPublisher';
import { PgHealthRepository } from './repositories/healthRepository';
import { EventPublisher } from './types';

dotenv.config();

const port = Number(process.env.PORT || 4002);
const databaseUrl = process.env.DATABASE_URL;
const jwtSecret = process.env.JWT_SECRET || 'campus-dev-secret';
const rabbitUrl = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
const activeMqUrl = process.env.ACTIVEMQ_URL;
const bookingQueue = process.env.BOOKING_QUEUE || 'booking.created';

if (!databaseUrl) {
  throw new Error('DATABASE_URL belum diatur');
}

async function bootstrap() {
  // Gunakan SSL jika koneksi ke Neon cloud (mengandung "neon.tech")
  const useSSL = databaseUrl!.includes('neon.tech');
  const pool = new Pool({
    connectionString: databaseUrl,
    ssl: useSSL ? { rejectUnauthorized: false } : false,
  });

  const repo = new PgHealthRepository(pool);
  await repo.init();
  console.log('[DB] Terhubung ke database dan tabel siap.');

  // Pilih publisher berdasarkan environment variable
  let publisher: EventPublisher;
  if (activeMqUrl) {
    publisher = new ActiveMqEventPublisher(activeMqUrl, bookingQueue);
  } else {
    publisher = new RabbitEventPublisher(rabbitUrl, bookingQueue);
  }
  await (publisher as any).connect();

  const app = createHealthApp(repo, publisher, jwtSecret);
  app.listen(port, () => {
    console.log(`health-service berjalan pada port ${port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Gagal menjalankan health-service', error);
  process.exit(1);
});
