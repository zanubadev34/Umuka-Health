import dotenv from 'dotenv';
import { Pool } from 'pg';
import { createNotificationApp } from './app';
import { startBookingConsumer } from './consumer/rabbitConsumer';
import { startActiveMqBookingConsumer } from './consumer/activemqConsumer';
import { PgNotificationRepository } from './repositories/notificationRepository';

dotenv.config();

const port = Number(process.env.PORT || 4003);
const databaseUrl = process.env.DATABASE_URL;
const jwtSecret = process.env.JWT_SECRET || 'campus-dev-secret';
const rabbitUrl = process.env.RABBITMQ_URL || 'amqp://localhost:5672';
const activeMqUrl = process.env.ACTIVEMQ_URL;
const bookingQueue = process.env.BOOKING_QUEUE || 'booking.created';

if (!databaseUrl) {
  throw new Error('DATABASE_URL belum diatur');
}

async function bootstrap() {
  const pool = new Pool({ connectionString: databaseUrl });
  const repo = new PgNotificationRepository(pool);
  await repo.init();

  if (activeMqUrl) {
    await startActiveMqBookingConsumer(repo, activeMqUrl, bookingQueue);
  } else {
    await startBookingConsumer(repo, rabbitUrl, bookingQueue);
  }

  const app = createNotificationApp(repo, jwtSecret);
  app.listen(port, () => {
    console.log(`notification-service berjalan pada port ${port}`);
  });
}

bootstrap().catch((error) => {
  console.error('Gagal menjalankan notification-service', error);
  process.exit(1);
});
