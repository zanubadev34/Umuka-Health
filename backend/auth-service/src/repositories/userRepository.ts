import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { Role, User, UserRepository } from '../types';

export class PgUserRepository implements UserRepository {
  constructor(private readonly pool: Pool) {}

  async init(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(160) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role VARCHAR(20) NOT NULL DEFAULT 'student',
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    // Alter table to add student/KTM columns if they don't exist
    const columns = [
      { name: 'nim', type: 'VARCHAR(50)' },
      { name: 'study_program', type: 'VARCHAR(150)' },
      { name: 'faculty', type: 'VARCHAR(150)' },
      { name: 'university', type: 'VARCHAR(150)' },
      { name: 'ktm_image_path', type: 'VARCHAR(255)' },
      { name: 'ttl', type: 'VARCHAR(150)' },
      { name: 'birth_place', type: 'VARCHAR(100)' },
      { name: 'birth_date', type: 'VARCHAR(100)' }
    ];

    for (const col of columns) {
      try {
        await this.pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS ${col.name} ${col.type}`);
      } catch (err) {
        console.warn(`[DB Warning] Failed adding column ${col.name}:`, err);
      }
    }

    // Seed default admin
    try {
      const existingAdmin = await this.pool.query("SELECT id FROM users WHERE email = $1", ['admin@umuka.ac.id']);
      if (existingAdmin.rows.length === 0) {
        const hash = await bcrypt.hash('admin123', 10);
        await this.pool.query(
          `INSERT INTO users (name, email, password_hash, role, university)
           VALUES ($1, $2, $3, $4, $5)`,
          ['Admin UMUKA', 'admin@umuka.ac.id', hash, 'admin', 'Universitas Muhammadiyah Karanganyar']
        );
        console.log('[DB Seed] Akun admin default (admin@umuka.ac.id) berhasil dibuat.');
      }
    } catch (seedErr) {
      console.warn('[DB Warning] Gagal membuat akun admin default:', seedErr);
    }
  }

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
    const result = await this.pool.query(
      `INSERT INTO users (name, email, password_hash, role, nim, study_program, faculty, university, ktm_image_path, ttl, birth_place, birth_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
       RETURNING id, name, email, password_hash, role, nim, study_program, faculty, university, ktm_image_path, ttl, birth_place, birth_date, created_at`,
      [
        input.name,
        input.email.toLowerCase(),
        input.passwordHash,
        input.role,
        input.nim || null,
        input.studyProgram || null,
        input.faculty || null,
        input.university || null,
        input.ktmImagePath || null,
        input.ttl || null,
        input.birthPlace || null,
        input.birthDate || null,
      ]
    );
    return this.mapRow(result.rows[0]);
  }

  async findByEmail(email: string): Promise<User | null> {
    const result = await this.pool.query(
      `SELECT id, name, email, password_hash, role, nim, study_program, faculty, university, ktm_image_path, ttl, birth_place, birth_date, created_at FROM users WHERE email = $1`,
      [email.toLowerCase()]
    );
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }

  async findById(id: number): Promise<User | null> {
    const result = await this.pool.query(
      `SELECT id, name, email, password_hash, role, nim, study_program, faculty, university, ktm_image_path, ttl, birth_place, birth_date, created_at FROM users WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? this.mapRow(result.rows[0]) : null;
  }

  private mapRow(row: any): User {
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.password_hash,
      role: row.role,
      createdAt: row.created_at?.toISOString?.() ?? String(row.created_at),
      nim: row.nim || undefined,
      studyProgram: row.study_program || undefined,
      faculty: row.faculty || undefined,
      university: row.university || undefined,
      ktmImagePath: row.ktm_image_path || undefined,
      ttl: row.ttl || undefined,
      birthPlace: row.birth_place || undefined,
      birthDate: row.birth_date || undefined,
    };
  }
}
