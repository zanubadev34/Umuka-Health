import net from 'net';
import { BookingCreatedEvent, EventPublisher } from '../types';

export class ActiveMqEventPublisher implements EventPublisher {
  private socket?: net.Socket;
  private connected = false;
  private reconnecting = false;
  private host: string = 'localhost';
  private port: number = 61613;

  constructor(private readonly url: string, private readonly queueName: string) {
    try {
      const parsedUrl = new URL(url);
      this.host = parsedUrl.hostname || 'localhost';
      this.port = parseInt(parsedUrl.port) || 61613;
    } catch (e) {
      console.error('[ActiveMQ Publisher] Gagal parse URL, fallback ke localhost:61613', e);
    }
  }

  async connect(): Promise<void> {
    if (this.connected) return;

    return new Promise((resolve) => {
      console.log(`[ActiveMQ Publisher] Menghubungkan ke stomp://${this.host}:${this.port}...`);
      const socket = net.connect(this.port, this.host);
      this.socket = socket;

      socket.on('connect', () => {
        const frame = `CONNECT\naccept-version:1.1,1.2\nhost:${this.host}\nlogin:admin\npasscode:admin\n\n\0`;
        socket.write(frame);
      });

      socket.on('data', (data) => {
        const response = data.toString().trim();
        if (response.startsWith('CONNECTED')) {
          this.connected = true;
          this.reconnecting = false;
          console.log(`[ActiveMQ Publisher] Terhubung ke ActiveMQ broker via STOMP`);
          resolve();
        }
      });

      socket.on('error', (err) => {
        console.warn(`[ActiveMQ Publisher] Koneksi error: ${err.message}`);
        this.connected = false;
        resolve(); // resolve agar tidak menghentikan jalannya aplikasi
        this.triggerReconnect();
      });

      socket.on('close', () => {
        if (this.connected) {
          console.warn('[ActiveMQ Publisher] Koneksi terputus.');
          this.connected = false;
        }
        this.triggerReconnect();
      });
    });
  }

  private triggerReconnect() {
    if (this.reconnecting) return;
    this.reconnecting = true;
    console.log('[ActiveMQ Publisher] Mencoba menghubungkan kembali dalam 5 detik...');
    setTimeout(() => {
      this.connect().catch(() => {
        this.reconnecting = false;
      });
    }, 5000);
  }

  async publishBookingCreated(event: BookingCreatedEvent): Promise<void> {
    if (!this.connected || !this.socket) {
      console.warn('[ActiveMQ Publisher] Skip publish event (ActiveMQ tidak terhubung)');
      return;
    }
    try {
      const body = JSON.stringify(event);
      const destination = this.queueName.startsWith('/') ? this.queueName : `/queue/${this.queueName}`;
      const frame = `SEND\ndestination:${destination}\ncontent-type:application/json\ncontent-length:${Buffer.byteLength(body)}\n\n${body}\0`;
      
      this.socket.write(frame);
      console.log(`[ActiveMQ Publisher] Event terkirim ke ${destination}`);
    } catch (err: any) {
      console.warn('[ActiveMQ Publisher] Gagal mengirim event:', err.message);
    }
  }
}
