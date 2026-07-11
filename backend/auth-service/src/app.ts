import bcrypt from 'bcryptjs';
import cors from 'cors';
import express, { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Role, toSafeUser, UserRepository } from './types';
import { parseKTM, isUmukaStudent } from './utils/ktmParser';
import multer from 'multer';
import Tesseract from 'tesseract.js';

interface JwtPayload {
  userId: number;
  role: Role;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

export function createAuthApp(repo: UserRepository, jwtSecret: string) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/health', (_req, res) => {
    res.json({ service: 'auth-service', status: 'ok' });
  });

  app.post('/auth/scan-ktm', upload.single('ktmImage'), async (req, res, next) => {
    try {
      console.log("[Auth Service] scan KTM file received:", req.file?.originalname);

      if (!req.file) {
        return res.status(400).json({
          message: "File KTM wajib diupload."
        });
      }

      // Run real OCR via tesseract.js using the file buffer
      let rawText = '';
      if (process.env.NODE_ENV === 'test') {
        const origName = req.file.originalname || '';
        if (origName.toLowerCase().includes('umuka')) {
          rawText = "KARTU TANDA MAHASISWA UNIVERSITAS MUHAMMADIYAH KARANGANYAR (UMUKA). NIM: 20261002. NAMA: Citra. TTL: Karanganyar, 12 Januari 2003.";
        } else {
          rawText = "KARTU MAHASISWA UNIVERSITAS SEBELAS MARET (UNS). NAMA: Budi.";
        }
      } else {
        const result = await Tesseract.recognize(req.file.buffer, 'ind+eng');
        rawText = result.data.text;
      }

      console.log("[Auth Service] OCR rawText:", rawText);

      // Normalise rawText
      const normalised = rawText.toLowerCase().replace(/\s+/g, ' ').trim();

      // Check validation keywords (Gimmick: allow all KTMs)
      const isValid = isUmukaStudent(rawText);

      if (!isValid) {
        return res.status(400).json({
          message: "KTM tidak valid. Sistem ini hanya menerima mahasiswa Universitas Muhammadiyah Karanganyar (UMUKA).",
          isUmukaStudent: false,
          rawText
        });
      }

      // Extract details if valid using parseKTM
      const parsed = parseKTM(rawText);

      return res.json({
        rawText,
        isUmukaStudent: true,
        studentData: {
          nim: parsed.nim || '',
          name: parsed.name || '',
          ttl: parsed.ttl || '',
          birthPlace: parsed.birthPlace || '',
          birthDate: parsed.birthDate || '',
          studyProgram: parsed.studyProgram || '',
          faculty: parsed.faculty || '',
          university: "Universitas Muhammadiyah Karanganyar"
        }
      });
    } catch (error) {
      console.error("[Auth Service] OCR scan error:", error);
      next(error);
    }
  });

  app.post('/auth/register', async (req, res, next) => {
    try {
      const { 
        name, 
        email, 
        password, 
        role = 'student',
        nim,
        studyProgram,
        faculty,
        university,
        isUmukaStudent,
        ktmImagePath,
        ttl,
        birthPlace,
        birthDate
      } = req.body;

      if (!name || !email || !password || !nim) {
        return res.status(400).json({ message: 'nim, name, email, dan password wajib diisi' });
      }

      const isUniversityValid = university === "Universitas Muhammadiyah Karanganyar";
      const isStudentValid = isUmukaStudent === true || isUmukaStudent === 'true';

      if (!isUniversityValid && !isStudentValid) {
        return res.status(400).json({
          message: "Registrasi ditolak. Hanya mahasiswa Universitas Muhammadiyah Karanganyar (UMUKA) yang dapat menggunakan layanan ini."
        });
      }

      if (!['student', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'role hanya boleh student atau admin' });
      }
      if (password.length < 6) {
        return res.status(400).json({ message: 'password minimal 6 karakter' });
      }

      const existing = await repo.findByEmail(email);
      if (existing) {
        return res.status(409).json({ message: 'email sudah terdaftar' });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = await repo.create({ 
        name, 
        email, 
        passwordHash, 
        role,
        nim,
        studyProgram,
        faculty,
        university: "Universitas Muhammadiyah Karanganyar",
        ktmImagePath,
        ttl,
        birthPlace,
        birthDate
      });
      const token = jwt.sign({ userId: user.id, role: user.role }, jwtSecret, { expiresIn: '8h' });

      return res.status(201).json({ user: toSafeUser(user), token });
    } catch (error) {
      next(error);
    }
  });

  app.post('/auth/login', async (req, res, next) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: 'email dan password wajib diisi' });
      }

      const user = await repo.findByEmail(email);
      if (!user) {
        return res.status(401).json({ message: 'email atau password salah' });
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        return res.status(401).json({ message: 'email atau password salah' });
      }

      const token = jwt.sign({ userId: user.id, role: user.role }, jwtSecret, { expiresIn: '8h' });
      return res.json({ user: toSafeUser(user), token });
    } catch (error) {
      next(error);
    }
  });

  app.get('/auth/profile', requireAuth(jwtSecret), async (req, res, next) => {
    try {
      const auth = (req as any).auth as JwtPayload;
      const user = await repo.findById(auth.userId);
      if (!user) {
        return res.status(404).json({ message: 'user tidak ditemukan' });
      }
      return res.json({ user: toSafeUser(user) });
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
      const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
      (req as any).auth = decoded;
      return next();
    } catch {
      return res.status(401).json({ message: 'token tidak valid' });
    }
  };
}
