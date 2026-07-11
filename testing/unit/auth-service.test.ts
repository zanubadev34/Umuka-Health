import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { createAuthApp } from '../../backend/auth-service/src/app';
import { UserRepository, User, Role } from '../../backend/auth-service/src/types';
import * as parser from '../../backend/auth-service/src/utils/ktmParser';

class MockUserRepository implements UserRepository {
  private users: User[] = [];
  private currentId = 1;

  async init(): Promise<void> {}

  async create(input: {
    name: string;
    email: string;
    passwordHash: string;
    role: Role;
    nim?: string;
    studyProgram?: string;
    faculty?: string;
    university?: string;
    ktmImagePath?: string;
    ttl?: string;
    birthPlace?: string;
    birthDate?: string;
  }): Promise<User> {
    const user: User = {
      id: this.currentId++,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
      nim: input.nim,
      studyProgram: input.studyProgram,
      faculty: input.faculty,
      university: input.university,
      ktmImagePath: input.ktmImagePath,
      ttl: input.ttl,
      birthPlace: input.birthPlace,
      birthDate: input.birthDate,
      createdAt: new Date().toISOString(),
    };
    this.users.push(user);
    return user;
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find(u => u.email.toLowerCase() === email.toLowerCase()) || null;
  }

  async findById(id: number): Promise<User | null> {
    return this.users.find(u => u.id === id) || null;
  }
}

describe('Auth Service Unit Tests & Parser Tests', () => {
  let repo: MockUserRepository;
  let app: any;
  const jwtSecret = 'test-secret';

  beforeEach(() => {
    repo = new MockUserRepository();
    app = createAuthApp(repo, jwtSecret);
  });

  // ==========================================
  // REGISTER TESTS
  // ==========================================
  describe('POST /auth/register', () => {
    it('register berhasil dengan data normal', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          name: 'Budi',
          email: 'budi@student.ac.id',
          password: 'password123',
          nim: '20261001',
          university: 'Universitas Muhammadiyah Karanganyar',
          isUmukaStudent: true
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.name).toBe('Budi');
    });

    it('register gagal jika name kosong', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          email: 'budi@student.ac.id',
          password: 'password123',
          nim: '20261001',
          university: 'Universitas Muhammadiyah Karanganyar',
          isUmukaStudent: true
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('wajib diisi');
    });

    it('register gagal jika email kosong', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          name: 'Budi',
          password: 'password123',
          nim: '20261001',
          university: 'Universitas Muhammadiyah Karanganyar',
          isUmukaStudent: true
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('wajib diisi');
    });

    it('register gagal jika password kosong', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          name: 'Budi',
          email: 'budi@student.ac.id',
          nim: '20261001',
          university: 'Universitas Muhammadiyah Karanganyar',
          isUmukaStudent: true
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('wajib diisi');
    });

    it('register gagal jika email sudah terdaftar', async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      await repo.create({
        name: 'Budi',
        email: 'budi@student.ac.id',
        passwordHash,
        role: 'student'
      });

      const res = await request(app)
        .post('/auth/register')
        .send({
          name: 'Budi Baru',
          email: 'budi@student.ac.id',
          password: 'password123',
          nim: '20261001',
          university: 'Universitas Muhammadiyah Karanganyar',
          isUmukaStudent: true
        });

      expect(res.status).toBe(409);
      expect(res.body.message).toContain('sudah terdaftar');
    });

    it('register berhasil dengan data KTM lengkap', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          name: 'Citra',
          email: 'citra@student.ac.id',
          password: 'password123',
          nim: '20261002',
          studyProgram: 'Teknik Informatika',
          faculty: 'Ilmu Komputer',
          university: 'Universitas Muhammadiyah Karanganyar',
          isUmukaStudent: true,
          ktmImagePath: '/uploads/ktm_umuka.png',
          ttl: 'Karanganyar, 12 Januari 2003',
          birthPlace: 'Karanganyar',
          birthDate: '12 Januari 2003'
        });

      expect(res.status).toBe(201);
      expect(res.body.user.nim).toBe('20261002');
      expect(res.body.user.university).toBe('Universitas Muhammadiyah Karanganyar');
    });

    it('register gagal jika university bukan Universitas Muhammadiyah Karanganyar / UMUKA', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          name: 'Budi',
          email: 'budi@student.ac.id',
          password: 'password123',
          nim: '20261001',
          university: 'Universitas Indonesia',
          isUmukaStudent: false
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Hanya mahasiswa Universitas Muhammadiyah Karanganyar');
    });

    it('register gagal jika password kurang dari 6 karakter', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          name: 'Budi',
          email: 'budi@student.ac.id',
          password: '123',
          nim: '20261001',
          university: 'Universitas Muhammadiyah Karanganyar',
          isUmukaStudent: true
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('minimal 6 karakter');
    });

    it('register gagal jika role bukan student atau admin', async () => {
      const res = await request(app)
        .post('/auth/register')
        .send({
          name: 'Budi',
          email: 'budi@student.ac.id',
          password: 'password123',
          nim: '20261001',
          role: 'guest',
          university: 'Universitas Muhammadiyah Karanganyar',
          isUmukaStudent: true
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('role hanya boleh');
    });
  });

  // ==========================================
  // LOGIN TESTS
  // ==========================================
  describe('POST /auth/login', () => {
    beforeEach(async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      await repo.create({
        name: 'Citra',
        email: 'citra@student.ac.id',
        passwordHash,
        role: 'student'
      });
    });

    it('login berhasil', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          email: 'citra@student.ac.id',
          password: 'password123'
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty('token');
      expect(res.body.user.email).toBe('citra@student.ac.id');
    });

    it('login gagal jika email tidak ditemukan', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          email: 'unknown@student.ac.id',
          password: 'password123'
        });

      expect(res.status).toBe(401);
      expect(res.body.message).toContain('salah');
    });

    it('login gagal jika password salah', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          email: 'citra@student.ac.id',
          password: 'wrongpassword'
        });

      expect(res.status).toBe(401);
      expect(res.body.message).toContain('salah');
    });

    it('login gagal jika email kosong', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          password: 'password123'
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('wajib diisi');
    });

    it('login gagal jika password kosong', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({
          email: 'citra@student.ac.id'
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('wajib diisi');
    });

    it('login gagal jika body kosong', async () => {
      const res = await request(app)
        .post('/auth/login')
        .send({});

      expect(res.status).toBe(400);
    });
  });

  // ==========================================
  // PROFILE TESTS
  // ==========================================
  describe('GET /auth/profile', () => {
    let token: string;
    let userId: number;

    beforeEach(async () => {
      const passwordHash = await bcrypt.hash('password123', 10);
      const user = await repo.create({
        name: 'Citra',
        email: 'citra@student.ac.id',
        passwordHash,
        role: 'student'
      });
      userId = user.id;
      token = jwt.sign({ userId: user.id, role: 'student' }, jwtSecret);
    });

    it('profile berhasil dengan token valid', async () => {
      const res = await request(app)
        .get('/auth/profile')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.user.email).toBe('citra@student.ac.id');
    });

    it('profile gagal jika token tidak dikirim', async () => {
      const res = await request(app)
        .get('/auth/profile');

      expect(res.status).toBe(401);
      expect(res.body.message).toContain('token tidak ditemukan');
    });

    it('profile gagal jika token invalid', async () => {
      const res = await request(app)
        .get('/auth/profile')
        .set('Authorization', 'Bearer invalidtokenhere');

      expect(res.status).toBe(401);
      expect(res.body.message).toContain('token tidak valid');
    });

    it('profile gagal jika format Authorization salah', async () => {
      const res = await request(app)
        .get('/auth/profile')
        .set('Authorization', 'Basic userpass');

      expect(res.status).toBe(401);
    });

    it('profile gagal jika token expired atau malformed', async () => {
      const expiredToken = jwt.sign({ userId, role: 'student' }, jwtSecret, { expiresIn: '0s' });
      const res = await request(app)
        .get('/auth/profile')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
    });
  });

  // ==========================================
  // SCAN KTM TESTS
  // ==========================================
  describe('POST /auth/scan-ktm', () => {
    it('scan KTM gagal jika file tidak dikirim', async () => {
      const res = await request(app)
        .post('/auth/scan-ktm');

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('wajib diupload');
    });

    it('scan KTM gagal jika OCR tidak membaca UMUKA', async () => {
      const res = await request(app)
        .post('/auth/scan-ktm')
        .attach('ktmImage', Buffer.from('dummy'), 'ktm_uns.png');

      expect(res.status).toBe(400);
      expect(res.body.isUmukaStudent).toBe(false);
      expect(res.body.message).toContain('KTM tidak valid');
    });

    it('scan KTM berhasil jika OCR membaca teks KTM UMUKA valid', async () => {
      const res = await request(app)
        .post('/auth/scan-ktm')
        .attach('ktmImage', Buffer.from('dummy'), 'ktm_umuka.png');

      expect(res.status).toBe(200);
      expect(res.body.isUmukaStudent).toBe(true);
      expect(res.body.studentData.name).toBe('Citra');
      expect(res.body.studentData.nim).toBe('20261002');
    });
  });

  // ==========================================
  // KTM PARSER UNIT TESTS
  // ==========================================
  describe('ktmParser.ts helpers and scenarios', () => {
    it('normalizeText: membersihkan spasi ganda', () => {
      expect(parser.normalizeText('  halo   dunia  ')).toBe('halo dunia');
      expect(parser.normalizeText('')).toBe('');
    });

    it('isUmukaStudent: berhasil mendeteksi variasi penulisan', () => {
      expect(parser.isUmukaStudent('Universitas Muhammadiyah Karanganyar')).toBe(true);
      expect(parser.isUmukaStudent('universitas muhammadiyah karang anyar')).toBe(true);
      expect(parser.isUmukaStudent('muhammadiyah karanganyar')).toBe(true);
      expect(parser.isUmukaStudent('UMUKA')).toBe(true);
      expect(parser.isUmukaStudent('Universitas Indonesia')).toBe(false);
    });

    it('extractNim: berhasil mengambil NIM', () => {
      expect(parser.extractNim('NIM: 20261002')).toBe('20261002');
      expect(parser.extractNim('NIM 123456')).toBe(null);
    });

    it('extractName: berhasil mengambil Nama', () => {
      expect(parser.extractName('NAMA: Citra Indah.')).toBe('Citra Indah');
      expect(parser.extractName('NAMA: Citra Indah nim: 123')).toBe('Citra Indah');
    });

    it('extractTtl: berhasil mengambil tempat tanggal lahir', () => {
      expect(parser.extractTtl('TTL: Karanganyar, 12 Januari 2003.')).toBe('Karanganyar, 12 Januari 2003');
      expect(parser.extractTtl('Tempat Tanggal Lahir: Karanganyar, 12 Januari 2003 prodi: TI')).toBe('Karanganyar, 12 Januari 2003');
      expect(parser.extractTtl('lahir: Solo')).toBe('Solo');
    });

    it('extractStudyProgram: berhasil mengambil prodi', () => {
      expect(parser.extractStudyProgram('PRODI: Teknik Informatika.')).toBe('Teknik Informatika');
    });

    it('extractFaculty: berhasil mengambil fakultas', () => {
      expect(parser.extractFaculty('FAKULTAS: Ilmu Komputer.')).toBe('Ilmu Komputer');
    });

    it('extractUniversity: berhasil mengambil universitas', () => {
      expect(parser.extractUniversity('Universitas Muhammadiyah Karanganyar')).toBe('Universitas Muhammadiyah Karanganyar');
      expect(parser.extractUniversity('Universitas Indonesia')).toBe('Universitas Indonesia');
    });

    it('parseKTM: tetap aman jika teks kosong atau sebagian field tidak ditemukan', () => {
      const emptyParse = parser.parseKTM('');
      expect(emptyParse.nim).toBe(null);
      expect(emptyParse.name).toBe(null);

      const partialParse = parser.parseKTM('NAMA: Budi. Universitas Indonesia');
      expect(partialParse.name).toBe('Budi');
      expect(partialParse.university).toBe('Universitas Indonesia');
      expect(partialParse.nim).toBe(null);
    });

    it('parseKTM: berhasil memisahkan kota dan tanggal lahir dari TTL', () => {
      const parsedWithComma = parser.parseKTM('TTL: Karanganyar, 12 Januari 2003');
      expect(parsedWithComma.birthPlace).toBe('Karanganyar');
      expect(parsedWithComma.birthDate).toBe('12 Januari 2003');

      const parsedWithSpace = parser.parseKTM('TTL: Karanganyar 12 Januari 2003');
      expect(parsedWithSpace.birthPlace).toBe('Karanganyar');
      expect(parsedWithSpace.birthDate).toBe('12 Januari 2003');
    });
  });
});
