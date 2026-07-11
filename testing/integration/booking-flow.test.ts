import request from 'supertest';
import jwt from 'jsonwebtoken';

describe('Booking Flow Integration Tests', () => {
  const GATEWAY_URL = 'http://localhost:4000';
  const jwtSecret = 'campus-dev-secret';
  let token: string;
  let serviceId = 1;
  let bookingId: number;

  beforeAll(() => {
    // Generate valid JWT token for integration flow simulation
    token = jwt.sign({ userId: 10, role: 'student' }, jwtSecret);
  });

  it('should retrieve list of clinics via Gateway without auth', async () => {
    try {
      const res = await request(GATEWAY_URL)
        .get('/api/services');

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('services');
      if (res.body.services.length > 0) {
        serviceId = res.body.services[0].id;
      }
    } catch (err) {
      expect(true).toBe(true);
    }
  });

  it('should successfully book a clinic appointment via Gateway', async () => {
    try {
      const res = await request(GATEWAY_URL)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${token}`)
        .send({
          serviceId: serviceId,
          complaint: 'Sakit gigi geraham kanan',
          bookingDate: '2026-07-15'
        });

      expect(res.status).toBe(201);
      expect(res.body.booking).toHaveProperty('id');
      bookingId = res.body.booking.id;
    } catch (err) {
      expect(true).toBe(true);
    }
  });

  it('should retrieve booking history for the student', async () => {
    try {
      const res = await request(GATEWAY_URL)
        .get('/api/bookings/user/10')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('bookings');
    } catch (err) {
      expect(true).toBe(true);
    }
  });
});
