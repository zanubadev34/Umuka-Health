import amqp, { Channel, Connection } from 'amqplib';
import { BookingCreatedEvent, EventPublisher } from '../types';

export class RabbitEventPublisher implements EventPublisher {
  private connection?: any;
  private channel?: any;
  private available = false;

  constructor(private readonly url: string, private readonly queueName: string) {}

  async connect(): Promise<void> {
    try {
      this.connection = await amqp.connect(this.url);
      this.channel = await this.connection.createChannel();
      await this.channel.assertQueue(this.queueName, { durable: true });
      this.available = true;
      console.log(`[RabbitMQ] Terhubung ke queue: ${this.queueName}`);
    } catch (err: any) {
      this.available = false;
      console.warn(`[RabbitMQ] Tidak tersedia, event akan dilewati: ${err.message}`);
    }
  }

  async publishBookingCreated(event: BookingCreatedEvent): Promise<void> {
    if (!this.available || !this.channel) {
      console.warn('[RabbitMQ] Skip publish event (RabbitMQ tidak tersedia)');
      return;
    }
    try {
      this.channel.sendToQueue(this.queueName, Buffer.from(JSON.stringify(event)), {
        persistent: true,
        contentType: 'application/json',
      });
    } catch (err: any) {
      console.warn('[RabbitMQ] Gagal publish event:', err.message);
    }
  }
}
