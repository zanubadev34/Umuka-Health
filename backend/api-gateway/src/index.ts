import cors from 'cors';
import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import jwt from 'jsonwebtoken';
import morgan from 'morgan';

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 4000);
const jwtSecret = process.env.JWT_SECRET || 'campus-dev-secret';

const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
const healthServiceUrl = process.env.HEALTH_SERVICE_URL || 'http://localhost:4002';
const notificationServiceUrl = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:4003';

app.use(cors());
app.use(morgan('dev'));

app.use((req, res, next) => {
  console.log(`[API Gateway] ${req.method} ${req.originalUrl || req.url}`);
  next();
});

app.get('/health', (_req, res) => {
  res.json({ service: 'api-gateway', status: 'ok' });
});

app.use('/api/auth/profile', requireAuth, createProxyMiddleware({
  target: authServiceUrl,
  changeOrigin: true,
  pathRewrite: (path, req: any) => req.originalUrl.replace('/api/auth', '/auth'),
}));

app.use('/api/auth', createProxyMiddleware({
  target: authServiceUrl,
  changeOrigin: true,
  pathRewrite: (path, req: any) => req.originalUrl.replace('/api/auth', '/auth'),
}));

app.use('/api/services', createProxyMiddleware({
  target: healthServiceUrl,
  changeOrigin: true,
  pathRewrite: (path, req: any) => req.originalUrl.replace('/api/services', '/services'),
}));

app.use('/api/bookings', requireAuth, createProxyMiddleware({
  target: healthServiceUrl,
  changeOrigin: true,
  pathRewrite: (path, req: any) => req.originalUrl.replace('/api/bookings', '/bookings'),
}));

app.use('/api/notifications', requireAuth, createProxyMiddleware({
  target: notificationServiceUrl,
  changeOrigin: true,
  pathRewrite: (path, req: any) => req.originalUrl.replace('/api/notifications', '/notifications'),
}));



app.use((_req, res) => {
  res.status(404).json({ message: 'route gateway tidak ditemukan' });
});

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'token tidak ditemukan di API Gateway' });
  }
  try {
    const token = header.replace('Bearer ', '');
    jwt.verify(token, jwtSecret);
    return next();
  } catch {
    return res.status(401).json({ message: 'token tidak valid di API Gateway' });
  }
}

export { app };

if (process.env.NODE_ENV !== 'test') {
  app.listen(port, () => {
    console.log(`api-gateway berjalan pada port ${port}`);
  });
}
