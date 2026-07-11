import net from 'net';
import { BookingCreatedEvent, NotificationRepository } from '../types';

let reconnecting = false;

export async function startActiveMqBookingConsumer(
  repo: NotificationRepository,
  activeMqUrl: string,
  queueName: string
): Promise<void> {
  let host = 'localhost';
  let port = 61613;

  try {
    const parsedUrl = new URL(activeMqUrl);
    host = parsedUrl.hostname || 'localhost';
    port = parseInt(parsedUrl.port) || 61613;
  } catch (e) {
    console.error('[ActiveMQ Consumer] Gagal parse URL, fallback ke localhost:61613', e);
  }

  return new Promise((resolve) => {
    console.log(`[ActiveMQ Consumer] Menghubungkan ke stomp://${host}:${port}...`);
    const socket = net.connect(port, host);

    socket.on('connect', () => {
      reconnecting = false; // Reset status reconnecting saat berhasil tersambung
      const connectFrame = `CONNECT\naccept-version:1.1,1.2\nhost:${host}\nlogin:admin\npasscode:admin\n\n\0`;
      socket.write(connectFrame);
    });

    let buffer = '';

    socket.on('data', async (data) => {
      buffer += data.toString();
      
      while (true) {
        const nullIdx = buffer.indexOf('\0');
        if (nullIdx === -1) break;
        
        const frameStr = buffer.substring(0, nullIdx);
        buffer = buffer.substring(nullIdx + 1);
        
        const trimmedFrame = frameStr.trim();
        const normalizedFrame = trimmedFrame.replace(/\r\n/g, '\n');

        if (normalizedFrame.startsWith('CONNECTED')) {
          console.log(`[ActiveMQ Consumer] Terhubung ke ActiveMQ broker. Subscribing ke ${queueName}`);
          const destination = queueName.startsWith('/') ? queueName : `/queue/${queueName}`;
          const subscribeFrame = `SUBSCRIBE\nid:sub-0\ndestination:${destination}\nack:auto\n\n\0`;
          socket.write(subscribeFrame);
          resolve(); // Selesai inisialisasi agar bootstrap tidak hang
        } else if (normalizedFrame.startsWith('MESSAGE')) {
          try {
            const headerEndIdx = normalizedFrame.indexOf('\n\n');
            if (headerEndIdx !== -1) {
              const bodyPart = normalizedFrame.substring(headerEndIdx + 2).trim();
              if (bodyPart) {
                const event = JSON.parse(bodyPart) as BookingCreatedEvent;
                console.log(`[ActiveMQ Consumer] Menerima event bookingId: ${event.bookingId}`);
                await repo.create({
                  userId: event.userId,
                  title: event.title || 'Notifikasi Booking',
                  message: event.message || `Booking ${event.bookingId} berhasil dibuat.`,
                });
              }
            }
          } catch (err: any) {
            console.error('[ActiveMQ Consumer] Gagal memproses event booking:', err.message);
          }
        }
      }
    });

    const triggerReconnect = () => {
      if (reconnecting) return;
      reconnecting = true;
      console.warn('[ActiveMQ Consumer] Koneksi terputus/gagal. Menghubungkan kembali dalam 5 detik...');
      setTimeout(() => {
        startActiveMqBookingConsumer(repo, activeMqUrl, queueName)
          .catch(() => {
            reconnecting = false;
          });
      }, 5000);
    };

    socket.on('error', (err) => {
      console.error(`[ActiveMQ Consumer] Koneksi error: ${err.message}`);
      resolve(); // resolve agar bootstrap tidak hang
      triggerReconnect();
    });

    socket.on('close', () => {
      resolve();
      triggerReconnect();
    });
  });
}
