import request from 'supertest';
import jwt from 'jsonwebtoken';
import { app } from '../../backend/api-gateway/src';

describe('API Gateway Unit Coverage Tests', () => {
  const jwtSecret = 'campus-dev-secret';
  let validToken: string;

  beforeAll(() => {
    validToken = jwt.sign({ userId: 10, role: 'student' }, jwtSecret);
  });

  it('GET /health mengembalikan status ok dari gateway', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('api-gateway');
    expect(res.body.status).toBe('ok');
  });

  it('Akses rute terproteksi tanpa Authorization header harus ditolak (401)', async () => {
    const res = await request(app).get('/api/bookings');
    expect(res.status).toBe(401);
    expect(res.body.message).toContain('token tidak ditemukan di API Gateway');
  });

  it('Akses rute terproteksi dengan format token salah harus ditolak (401)', async () => {
    const res = await request(app)
      .get('/api/bookings')
      .set('Authorization', 'Basic dGVzdDp0ZXN0');
    expect(res.status).toBe(401);
    expect(res.body.message).toContain('token tidak ditemukan di API Gateway');
  });

  it('Akses rute terproteksi dengan token tidak valid harus ditolak (401)', async () => {
    const res = await request(app)
      .get('/api/bookings')
      .set('Authorization', 'Bearer token-invalid-di-sini');
    expect(res.status).toBe(401);
    expect(res.body.message).toContain('token tidak valid di API Gateway');
  });

  it('Akses rute terproteksi dengan token valid lolos middleware (akan mencoba mem-proxy)', async () => {
    // Rute ini akan lolos middleware requireAuth dan diteruskan ke http-proxy-middleware.
    // Jika server tujuan offline, ia akan melempar error koneksi/status 500, tetapi requireAuth sudah ter-cover sepenuhnya.
    const res = await request(app)
      .get('/api/bookings')
      .set('Authorization', `Bearer ${validToken}`);
    
    // Status bisa 500 karena service backend offline saat unit test running, yang berarti requireAuth lolos
    expect([500, 502, 504, 404, 200]).toContain(res.status);
  });

  it('Akses rute yang tidak terdaftar harus mengembalikan status 404', async () => {
    const res = await request(app).get('/api/non-existent-route-random');
    expect(res.status).toBe(404);
    expect(res.body.message).toContain('route gateway tidak ditemukan');
  });
});
