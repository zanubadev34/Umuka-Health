import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createHealthApp } from '../src/app';
import { Booking, BookingCreatedEvent, BookingStatus, CampusService, EventPublisher, HealthRepository } from '../src/types';

class MemoryHealthRepository implements HealthRepository {
  services: CampusService[] = [
    { id: 1, name: 'Konsultasi Dokter Umum', description: 'Pemeriksaan umum', operationalHours: '08.00-14.00' },
  ];
  bookings: Booking[] = [];
  nextBookingId = 1;

  async init(): Promise<void> {}
  async listServices(): Promise<CampusService[]> { return this.services; }
  async findServiceById(id: number): Promise<CampusService | null> { return this.services.find((s) => s.id === id) ?? null; }
  async createBooking(input: { userId: number; serviceId: number; complaint: string; bookingDate: string }): Promise<Booking> {
    const booking: Booking = {
      id: this.nextBookingId++,
      userId: input.userId,
      serviceId: input.serviceId,
      complaint: input.complaint,
      bookingDate: input.bookingDate,
      status: 'menunggu',
      createdAt: new Date().toISOString(),
    };
    this.bookings.push(booking);
    return booking;
  }
  async listBookingsByUser(userId: number): Promise<Booking[]> { return this.bookings.filter((b) => b.userId === userId); }
  async listAllBookings(): Promise<Booking[]> { return this.bookings; }
  async updateBookingStatus(id: number, status: BookingStatus): Promise<Booking | null> {
    const booking = this.bookings.find((b) => b.id === id);
    if (!booking) return null;
    booking.status = status;
    return booking;
  }
  async completeBooking(id: number, data: { diagnosis: string; diseaseDescription: string; medicine: string; totalFee: number }): Promise<Booking | null> {
    const booking = this.bookings.find((b) => b.id === id);
    if (!booking) return null;
    booking.status = 'selesai';
    booking.diagnosis = data.diagnosis;
    booking.diseaseDescription = data.diseaseDescription;
    booking.medicine = data.medicine;
    booking.totalFee = data.totalFee;
    return booking;
  }
  async deleteAllBookingsByUser(userId: number): Promise<void> {
    this.bookings = this.bookings.filter((b) => b.userId !== userId);
  }
}

class MemoryPublisher implements EventPublisher {
  events: BookingCreatedEvent[] = [];
  async publishBookingCreated(event: BookingCreatedEvent): Promise<void> {
    this.events.push(event);
  }
}

describe('health-service', () => {
  const jwtSecret = 'test-secret';
  const studentToken = jwt.sign({ userId: 10, role: 'student' }, jwtSecret);
  const adminToken = jwt.sign({ userId: 1, role: 'admin' }, jwtSecret);

  it('menampilkan daftar layanan', async () => {
    const app = createHealthApp(new MemoryHealthRepository(), new MemoryPublisher(), jwtSecret);
    const response = await request(app).get('/services');
    expect(response.status).toBe(200);
    expect(response.body.services).toHaveLength(1);
  });

  it('membuat booking dan publish event notifikasi', async () => {
    const repo = new MemoryHealthRepository();
    const publisher = new MemoryPublisher();
    const app = createHealthApp(repo, publisher, jwtSecret);

    const response = await request(app)
      .post('/bookings')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ serviceId: 1, complaint: 'Demam', bookingDate: '2026-07-01T09:00:00.000Z' });

    expect(response.status).toBe(201);
    expect(response.body.booking.status).toBe('menunggu');
    expect(publisher.events).toHaveLength(1);
  });

  it('admin dapat mengubah status booking', async () => {
    const repo = new MemoryHealthRepository();
    const app = createHealthApp(repo, new MemoryPublisher(), jwtSecret);
    const create = await request(app)
      .post('/bookings')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ serviceId: 1, complaint: 'Batuk', bookingDate: '2026-07-01T10:00:00.000Z' });

    const update = await request(app)
      .put(`/bookings/${create.body.booking.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'diproses' });

    expect(update.status).toBe(200);
    expect(update.body.booking.status).toBe('diproses');
  });
});
