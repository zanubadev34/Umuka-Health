import { Pool } from 'pg';
import { Notification, NotificationRepository } from '../types';

export class PgNotificationRepository implements NotificationRepository {
  constructor(private readonly pool: Pool) {}

  async init(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS notifications (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        title VARCHAR(160) NOT NULL,
        message TEXT NOT NULL,
        is_read BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);
  }

  async create(input: { userId: number; title: string; message: string }): Promise<Notification> {
    const result = await this.pool.query(
      `INSERT INTO notifications (user_id, title, message)
       VALUES ($1, $2, $3)
       RETURNING id, user_id, title, message, is_read, created_at`,
      [input.userId, input.title, input.message]
    );
    return this.mapRow(result.rows[0]);
  }

  async listByUser(userId: number): Promise<Notification[]> {
    const result = await this.pool.query(
      `SELECT id, user_id, title, message, is_read, created_at
       FROM notifications WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );
    return result.rows.map(this.mapRow);
  }

  async markAsRead(id: number, userId: number): Promise<Notification | null> {
    const result = await this.pool.query(
      `UPDATE notifications SET is_read = TRUE WHERE id = $1 AND user_id = $2
       RETURNING id, user_id, title, message, is_read, created_at`,
      [id, userId]
    );
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }

  async deleteByUser(userId: number): Promise<void> {
    await this.pool.query(
      `DELETE FROM notifications WHERE user_id = $1`,
      [userId]
    );
  }

  private mapRow(row: any): Notification {
    return {
      id: row.id,
      userId: row.user_id,
      title: row.title,
      message: row.message,
      isRead: row.is_read,
      createdAt: row.created_at?.toISOString?.() ?? String(row.created_at),
    };
  }
}
