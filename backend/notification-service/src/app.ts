import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { NotificationRepository, Role } from './types';

interface AuthPayload {
  userId: number;
  role: Role;
}

export function createNotificationApp(repo: NotificationRepository, jwtSecret: string) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ service: 'notification-service', status: 'ok' });
  });

  app.get('/notifications/user/:userId', requireAuth(jwtSecret), async (req, res, next) => {
    try {
      const auth = (req as any).auth as AuthPayload;
      const requestedUserId = Number(req.params.userId);
      if (auth.role !== 'admin' && auth.userId !== requestedUserId) {
        return res.status(403).json({ message: 'tidak boleh melihat notifikasi user lain' });
      }
      const notifications = await repo.listByUser(requestedUserId);
      return res.json({ notifications });
    } catch (error) {
      next(error);
    }
  });

  app.put('/notifications/:id/read', requireAuth(jwtSecret), async (req, res, next) => {
    try {
      const auth = (req as any).auth as AuthPayload;
      const notification = await repo.markAsRead(Number(req.params.id), auth.userId);
      if (!notification) {
        return res.status(404).json({ message: 'notifikasi tidak ditemukan' });
      }
      return res.json({ notification });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/notifications/user/:userId', requireAuth(jwtSecret), async (req, res, next) => {
    try {
      const auth = (req as any).auth as AuthPayload;
      const requestedUserId = Number(req.params.userId);
      if (auth.role !== 'admin' && auth.userId !== requestedUserId) {
        return res.status(403).json({ message: 'tidak boleh menghapus notifikasi user lain' });
      }
      await repo.deleteByUser(requestedUserId);
      return res.json({ message: 'Semua riwayat notifikasi berhasil dihapus' });
    } catch (error) {
      next(error);
    }
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    res.status(500).json({ message: 'terjadi kesalahan server' });
  });

  return app;
}

function requireAuth(jwtSecret: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'token tidak ditemukan' });
    }
    try {
      const token = header.replace('Bearer ', '');
      const decoded = jwt.verify(token, jwtSecret) as AuthPayload;
      (req as any).auth = decoded;
      return next();
    } catch {
      return res.status(401).json({ message: 'token tidak valid' });
    }
  };
}
