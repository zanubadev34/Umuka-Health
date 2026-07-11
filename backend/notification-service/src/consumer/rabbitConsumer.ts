import amqp from 'amqplib';
import { BookingCreatedEvent, NotificationRepository } from '../types';

export async function startBookingConsumer(
  repo: NotificationRepository,
  rabbitUrl: string,
  queueName: string
): Promise<void> {
  const connection = await amqp.connect(rabbitUrl);
  const channel = await connection.createChannel();
  await channel.assertQueue(queueName, { durable: true });

  channel.consume(queueName, async (message) => {
    if (!message) return;

    try {
      const event = JSON.parse(message.content.toString()) as BookingCreatedEvent;
      await repo.create({
        userId: event.userId,
        title: event.title || 'Notifikasi Booking',
        message: event.message || `Booking ${event.bookingId} berhasil dibuat.`,
      });
      channel.ack(message);
    } catch (error) {
      console.error('Gagal memproses event booking', error);
      channel.nack(message, false, false);
    }
  });

  console.log(`notification-service mendengarkan queue ${queueName}`);
}
