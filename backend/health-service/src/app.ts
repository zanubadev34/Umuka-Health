import cors from 'cors';
import express, { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { BookingStatus, EventPublisher, HealthRepository, Role } from './types';

interface AuthPayload {
  userId: number;
  role: Role;
}

const validStatuses: BookingStatus[] = ['menunggu', 'diproses', 'selesai', 'dibatalkan'];

export function createHealthApp(repo: HealthRepository, publisher: EventPublisher, jwtSecret: string) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ service: 'health-service', status: 'ok' });
  });

  app.get('/services', async (_req, res, next) => {
    try {
      const services = await repo.listServices();
      res.json({ services });
    } catch (error) {
      next(error);
    }
  });

  app.get('/services/:id', async (req, res, next) => {
    try {
      const service = await repo.findServiceById(Number(req.params.id));
      if (!service) {
        return res.status(404).json({ message: 'layanan tidak ditemukan' });
      }
      res.json({ service });
    } catch (error) {
      next(error);
    }
  });

  app.post('/bookings', requireAuth(jwtSecret), async (req, res, next) => {
    try {
      const auth = (req as any).auth as AuthPayload;
      const { serviceId, complaint = '', bookingDate } = req.body;

      if (!serviceId || !bookingDate) {
        return res.status(400).json({ message: 'serviceId dan bookingDate wajib diisi' });
      }

      const service = await repo.findServiceById(Number(serviceId));
      if (!service) {
        return res.status(404).json({ message: 'layanan tidak ditemukan' });
      }

      const booking = await repo.createBooking({
        userId: auth.userId,
        serviceId: Number(serviceId),
        complaint,
        bookingDate,
      });

      try {
        await publisher.publishBookingCreated({
          bookingId: booking.id,
          userId: booking.userId,
          serviceId: booking.serviceId,
          status: booking.status,
          title: 'Booking Berhasil',
          message: `Booking untuk ${service.name} berhasil dibuat dan berstatus ${booking.status}.`,
        });
      } catch (pubError) {
        console.error('[Health Service] Gagal mempublikasikan event notifikasi:', pubError);
      }

      return res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  });

  app.get('/bookings/user/:userId', requireAuth(jwtSecret), async (req, res, next) => {
    try {
      const auth = (req as any).auth as AuthPayload;
      const requestedUserId = Number(req.params.userId);
      if (auth.role !== 'admin' && auth.userId !== requestedUserId) {
        return res.status(403).json({ message: 'tidak boleh melihat booking user lain' });
      }
      const bookings = await repo.listBookingsByUser(requestedUserId);
      return res.json({ bookings });
    } catch (error) {
      next(error);
    }
  });

  app.delete('/bookings/user/:userId', requireAuth(jwtSecret), async (req, res, next) => {
    try {
      const auth = (req as any).auth as AuthPayload;
      const requestedUserId = Number(req.params.userId);
      if (auth.role !== 'admin' && auth.userId !== requestedUserId) {
        return res.status(403).json({ message: 'tidak boleh menghapus booking user lain' });
      }
      await repo.deleteAllBookingsByUser(requestedUserId);
      return res.json({ message: 'Semua riwayat booking pendaftaran berhasil dihapus' });
    } catch (error) {
      next(error);
    }
  });

  app.put('/bookings/:id/status', requireAuth(jwtSecret), requireAdmin, async (req, res, next) => {
    try {
      const { status } = req.body;
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'status tidak valid' });
      }
      const booking = await repo.updateBookingStatus(Number(req.params.id), status);
      if (!booking) {
        return res.status(404).json({ message: 'booking tidak ditemukan' });
      }
      return res.json({ booking });
    } catch (error) {
      next(error);
    }
  });

  // Admin: list semua booking
  app.get('/bookings/all', requireAuth(jwtSecret), requireAdmin, async (_req, res, next) => {
    try {
      const bookings = await repo.listAllBookings();
      return res.json({ bookings });
    } catch (error) {
      next(error);
    }
  });

  // Admin: selesaikan booking + isi data medis
  app.put('/bookings/:id/complete', requireAuth(jwtSecret), requireAdmin, async (req, res, next) => {
    try {
      const { diagnosis, diseaseDescription, medicine, totalFee } = req.body;
      if (!diagnosis || !medicine || totalFee == null) {
        return res.status(400).json({ message: 'diagnosis, medicine, dan totalFee wajib diisi' });
      }

      const booking = await repo.completeBooking(Number(req.params.id), {
        diagnosis,
        diseaseDescription: diseaseDescription || '',
        medicine,
        totalFee: Number(totalFee),
      });

      if (!booking) {
        return res.status(404).json({ message: 'booking tidak ditemukan' });
      }

      // Kirim notifikasi ke mahasiswa
      try {
        const service = await repo.findServiceById(booking.serviceId);
        const serviceName = service ? service.name : 'Layanan Kesehatan';
        await publisher.publishBookingCreated({
          bookingId: booking.id,
          userId: booking.userId,
          serviceId: booking.serviceId,
          status: booking.status,
          title: 'Booking Selesai',
          message: `Booking ${serviceName} telah selesai. Diagnosis: ${diagnosis}. Obat: ${medicine}. Total biaya: Rp${Number(totalFee).toLocaleString('id-ID')}.`,
        });
      } catch (pubError) {
        console.error('[Health Service] Gagal mempublikasikan notifikasi complete:', pubError);
      }

      return res.json({ booking });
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

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const auth = (req as any).auth as AuthPayload;
  if (auth.role !== 'admin') {
    return res.status(403).json({ message: 'hanya admin yang boleh mengubah status booking' });
  }
  return next();
}
