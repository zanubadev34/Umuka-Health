import request from 'supertest';
import jwt from 'jsonwebtoken';
import { createHealthApp } from '../../backend/health-service/src/app';
import { 
  HealthRepository, 
  CampusService, 
  Booking, 
  BookingStatus,
  EventPublisher,
  BookingCreatedEvent
} from '../../backend/health-service/src/types';

class MockHealthRepository implements HealthRepository {
  public services: CampusService[] = [
    { id: 1, name: 'Poli Umum', description: 'Poli Umum Desc', operationalHours: '08:00 - 15:00' },
    { id: 2, name: 'Poli Gigi', description: 'Poli Gigi Desc', operationalHours: '09:00 - 16:00' }
  ];
  public bookings: Booking[] = [];
  private currentId = 1;

  async init(): Promise<void> {}

  async listServices(): Promise<CampusService[]> {
    return this.services;
  }

  async findServiceById(id: number): Promise<CampusService | null> {
    return this.services.find(s => s.id === id) || null;
  }

  async createBooking(input: { userId: number; serviceId: number; complaint: string; bookingDate: string }): Promise<Booking> {
    const booking: Booking = {
      id: this.currentId++,
      userId: input.userId,
      serviceId: input.serviceId,
      complaint: input.complaint,
      bookingDate: input.bookingDate,
      status: 'menunggu',
      createdAt: new Date().toISOString()
    };
    this.bookings.push(booking);
    return booking;
  }

  async listBookingsByUser(userId: number): Promise<Booking[]> {
    return this.bookings.filter(b => b.userId === userId);
  }

  async updateBookingStatus(id: number, status: BookingStatus): Promise<Booking | null> {
    const booking = this.bookings.find(b => b.id === id);
    if (booking) {
      booking.status = status;
      return booking;
    }
    return null;
  }

  async listAllBookings(): Promise<Booking[]> {
    return this.bookings;
  }

  async completeBooking(id: number, data: any): Promise<Booking | null> {
    const booking = this.bookings.find(b => b.id === id);
    if (booking) {
      booking.status = 'selesai';
      booking.diagnosis = data.diagnosis;
      booking.diseaseDescription = data.diseaseDescription;
      booking.medicine = data.medicine;
      booking.totalFee = data.totalFee;
      return booking;
    }
    return null;
  }

  async deleteAllBookingsByUser(userId: number): Promise<void> {
    this.bookings = this.bookings.filter(b => b.userId !== userId);
  }
}

class MockEventPublisher implements EventPublisher {
  public published: BookingCreatedEvent[] = [];
  public shouldFail = false;

  async connect(): Promise<void> {}
  async publishBookingCreated(event: BookingCreatedEvent): Promise<void> {
    if (this.shouldFail) {
      throw new Error('RabbitMQ connection lost');
    }
    this.published.push(event);
  }
}

describe('Health Service Unit Tests', () => {
  let repo: MockHealthRepository;
  let publisher: MockEventPublisher;
  let app: any;
  const jwtSecret = 'test-secret';
  let validToken: string;
  let adminToken: string;

  beforeEach(() => {
    repo = new MockHealthRepository();
    publisher = new MockEventPublisher();
    app = createHealthApp(repo, publisher, jwtSecret);

    validToken = jwt.sign({ userId: 10, role: 'student' }, jwtSecret);
    adminToken = jwt.sign({ userId: 1, role: 'admin' }, jwtSecret);
  });

  // ==========================================
  // HEALTH CHECK
  // ==========================================
  it('GET /health mengembalikan status health-service ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('health-service');
    expect(res.body.status).toBe('ok');
  });

  // ==========================================
  // CLINIC SERVICES
  // ==========================================
  it('GET daftar layanan berhasil', async () => {
    const res = await request(app).get('/services');
    expect(res.status).toBe(200);
    expect(res.body.services).toHaveLength(2);
    expect(res.body.services[0].name).toBe('Poli Umum');
  });

  it('GET detail layanan berdasarkan id berhasil', async () => {
    const res = await request(app).get('/services/1');
    expect(res.status).toBe(200);
    expect(res.body.service.name).toBe('Poli Umum');
  });

  it('GET detail layanan gagal jika id tidak ditemukan', async () => {
    const res = await request(app).get('/services/999');
    expect(res.status).toBe(404);
    expect(res.body.message).toContain('tidak ditemukan');
  });

  // ==========================================
  // CLINIC BOOKINGS
  // ==========================================
  it('create booking berhasil', async () => {
    const res = await request(app)
      .post('/bookings')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        serviceId: 1,
        complaint: 'Sakit gigi',
        bookingDate: '2026-07-10'
      });

    expect(res.status).toBe(201);
    expect(res.body.booking).toHaveProperty('id');
    expect(res.body.booking.complaint).toBe('Sakit gigi');
    expect(publisher.published).toHaveLength(1);
  });

  it('create booking gagal jika userId kosong (tidak terautentikasi)', async () => {
    const res = await request(app)
      .post('/bookings')
      .send({
        serviceId: 1,
        complaint: 'Sakit gigi',
        bookingDate: '2026-07-10'
      });

    expect(res.status).toBe(401);
  });

  it('create booking gagal jika serviceId kosong', async () => {
    const res = await request(app)
      .post('/bookings')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        complaint: 'Sakit gigi',
        bookingDate: '2026-07-10'
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('wajib diisi');
  });

  it('create booking gagal jika bookingDate kosong', async () => {
    const res = await request(app)
      .post('/bookings')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        serviceId: 1,
        complaint: 'Sakit gigi'
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toContain('wajib diisi');
  });

  it('create booking gagal jika body kosong', async () => {
    const res = await request(app)
      .post('/bookings')
      .set('Authorization', `Bearer ${validToken}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it('create booking tetap berhasil jika complaint kosong (optional)', async () => {
    const res = await request(app)
      .post('/bookings')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        serviceId: 1,
        bookingDate: '2026-07-10'
      });

    expect(res.status).toBe(201);
    expect(res.body.booking.complaint).toBe('');
  });

  // ==========================================
  // BOOKING HISTORY
  // ==========================================
  it('get booking history berdasarkan userId berhasil', async () => {
    await repo.createBooking({
      userId: 10,
      serviceId: 1,
      complaint: 'Demam',
      bookingDate: '2026-07-01'
    });

    const res = await request(app)
      .get('/bookings/user/10')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(1);
    expect(res.body.bookings[0].complaint).toBe('Demam');
  });

  it('get booking history mengembalikan array kosong jika user belum punya booking', async () => {
    const res = await request(app)
      .get('/bookings/user/10')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toHaveLength(0);
  });

  it('get booking history gagal jika userId tidak valid (intip user lain)', async () => {
    const res = await request(app)
      .get('/bookings/user/99')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).toBe(403);
  });

  // ==========================================
  // UPDATE STATUS
  // ==========================================
  it('update status berhasil oleh admin', async () => {
    const booking = await repo.createBooking({
      userId: 10,
      serviceId: 1,
      complaint: 'Gigi berlubang',
      bookingDate: '2026-07-05'
    });

    const res = await request(app)
      .put(`/bookings/${booking.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'selesai'
      });

    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('selesai');
  });

  it('update status gagal jika booking id tidak ditemukan', async () => {
    const res = await request(app)
      .put('/bookings/9999/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'selesai'
      });

    expect(res.status).toBe(404);
  });

  it('update status gagal jika status kosong', async () => {
    const res = await request(app)
      .put('/bookings/1/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});

    expect(res.status).toBe(400);
  });

  it('update status gagal jika status tidak valid', async () => {
    const res = await request(app)
      .put('/bookings/1/status')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'invalid-status-here'
      });

    expect(res.status).toBe(400);
  });

  it('update status gagal jika role bukan admin', async () => {
    const res = await request(app)
      .put('/bookings/1/status')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        status: 'selesai'
      });

    expect(res.status).toBe(403);
  });

  // ==========================================
  // MESSAGE BROKER FAILSAFE
  // ==========================================
  it('jika publish event gagal, server tetap mengembalikan response yang aman (201)', async () => {
    publisher.shouldFail = true;

    const res = await request(app)
      .post('/bookings')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        serviceId: 1,
        complaint: 'Migrain',
        bookingDate: '2026-07-10'
      });

    expect(res.status).toBe(201);
    expect(res.body.booking.complaint).toBe('Migrain');
  });

  // ==========================================
  // DELETE BOOKINGS BY USER
  // ==========================================
  it('DELETE /bookings/user/:userId berhasil menghapus milik sendiri', async () => {
    await repo.createBooking({ userId: 10, serviceId: 1, complaint: 'Demam', bookingDate: '2026-07-01' });
    const res = await request(app)
      .delete('/bookings/user/10')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('berhasil dihapus');
  });

  it('DELETE /bookings/user/:userId gagal menghapus milik orang lain oleh student', async () => {
    const res = await request(app)
      .delete('/bookings/user/99')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).toBe(403);
  });

  it('DELETE /bookings/user/:userId berhasil menghapus milik siapa saja oleh admin', async () => {
    await repo.createBooking({ userId: 10, serviceId: 1, complaint: 'Demam', bookingDate: '2026-07-01' });
    const res = await request(app)
      .delete('/bookings/user/10')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
  });

  // ==========================================
  // GET ALL BOOKINGS (ADMIN)
  // ==========================================
  it('GET /bookings/all berhasil jika diakses oleh admin', async () => {
    const res = await request(app)
      .get('/bookings/all')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.bookings).toBeDefined();
  });

  it('GET /bookings/all gagal jika diakses oleh non-admin', async () => {
    const res = await request(app)
      .get('/bookings/all')
      .set('Authorization', `Bearer ${validToken}`);

    expect(res.status).toBe(403);
  });

  // ==========================================
  // COMPLETE BOOKINGS (ADMIN)
  // ==========================================
  it('PUT /bookings/:id/complete berhasil menyelesaikan booking oleh admin', async () => {
    const booking = await repo.createBooking({ userId: 10, serviceId: 1, complaint: 'Demam', bookingDate: '2026-07-01' });
    const res = await request(app)
      .put(`/bookings/${booking.id}/complete`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        diagnosis: 'Flu',
        diseaseDescription: 'Istirahat yang cukup',
        medicine: 'Paracetamol',
        totalFee: 15000
      });

    expect(res.status).toBe(200);
    expect(res.body.booking.status).toBe('selesai');
    expect(res.body.booking.diagnosis).toBe('Flu');
  });

  it('PUT /bookings/:id/complete gagal jika data input tidak lengkap oleh admin', async () => {
    const res = await request(app)
      .put('/bookings/1/complete')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        diagnosis: 'Flu'
      });

    expect(res.status).toBe(400);
  });

  it('PUT /bookings/:id/complete gagal jika booking id tidak ditemukan', async () => {
    const res = await request(app)
      .put('/bookings/9999/complete')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        diagnosis: 'Flu',
        diseaseDescription: 'Istirahat',
        medicine: 'Paracetamol',
        totalFee: 15000
      });

    expect(res.status).toBe(404);
  });

  it('PUT /bookings/:id/complete gagal jika diakses oleh non-admin', async () => {
    const res = await request(app)
      .put('/bookings/1/complete')
      .set('Authorization', `Bearer ${validToken}`)
      .send({
        diagnosis: 'Flu',
        diseaseDescription: 'Istirahat',
        medicine: 'Paracetamol',
        totalFee: 15000
      });

    expect(res.status).toBe(403);
  });
});
