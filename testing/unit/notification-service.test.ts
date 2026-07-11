import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createNotificationApp } from '../../backend/notification-service/src/app';
import { Notification, NotificationRepository } from '../../backend/notification-service/src/types';

class MemoryNotificationRepository implements NotificationRepository {
  notifications: Notification[] = [];
  nextId = 1;
  async init(): Promise<void> {}
  async create(input: { userId: number; title: string; message: string }): Promise<Notification> {
    const notification: Notification = {
      id: this.nextId++,
      userId: input.userId,
      title: input.title,
      message: input.message,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    this.notifications.push(notification);
    return notification;
  }
  async listByUser(userId: number): Promise<Notification[]> {
    return this.notifications.filter((n) => n.userId === userId);
  }
  async markAsRead(id: number, userId: number): Promise<Notification | null> {
    const notification = this.notifications.find((n) => n.id === id && n.userId === userId);
    if (!notification) return null;
    notification.isRead = true;
    return notification;
  }
  async deleteByUser(userId: number): Promise<void> {
    this.notifications = this.notifications.filter((n) => n.userId !== userId);
  }
}

describe('notification-service', () => {
  const jwtSecret = 'test-secret';
  const token = jwt.sign({ userId: 10, role: 'student' }, jwtSecret);

  it('menampilkan notifikasi berdasarkan user', async () => {
    const repo = new MemoryNotificationRepository();
    await repo.create({ userId: 10, title: 'Booking Berhasil', message: 'Booking berhasil dibuat.' });
    const app = createNotificationApp(repo, jwtSecret);

    const response = await request(app)
      .get('/notifications/user/10')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.notifications).toHaveLength(1);
  });

  it('menandai notifikasi sebagai dibaca', async () => {
    const repo = new MemoryNotificationRepository();
    const notification = await repo.create({ userId: 10, title: 'Info', message: 'Pesan testing.' });
    const app = createNotificationApp(repo, jwtSecret);

    const response = await request(app)
      .put(`/notifications/${notification.id}/read`)
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.notification.isRead).toBe(true);
  });

  it('menghapus semua notifikasi berdasarkan user', async () => {
    const repo = new MemoryNotificationRepository();
    await repo.create({ userId: 10, title: 'Info', message: 'Pesan testing.' });
    const app = createNotificationApp(repo, jwtSecret);

    const response = await request(app)
      .delete('/notifications/user/10')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toContain('berhasil dihapus');

    const list = await repo.listByUser(10);
    expect(list).toHaveLength(0);
  });
});
