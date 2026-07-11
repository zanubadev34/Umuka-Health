import request from 'supertest';
import { createAuthApp } from '../src/app';
import { Role, User, UserRepository } from '../src/types';

class InMemoryUserRepository implements UserRepository {
  private users: User[] = [];
  private nextId = 1;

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
      id: this.nextId++,
      name: input.name,
      email: input.email.toLowerCase(),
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
    return this.users.find((u) => u.email === email.toLowerCase()) ?? null;
  }

  async findById(id: number): Promise<User | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }
}

describe('auth-service', () => {
  const jwtSecret = 'test-secret';

  it('register user baru dan mengembalikan token', async () => {
    const app = createAuthApp(new InMemoryUserRepository(), jwtSecret);
    const response = await request(app).post('/auth/register').send({
      name: 'Budi',
      email: 'budi@student.ac.id',
      password: 'password123',
      role: 'student',
      nim: '20261001',
      university: 'Universitas Muhammadiyah Karanganyar',
      isUmukaStudent: true
    });

    expect(response.status).toBe(201);
    expect(response.body.user.email).toBe('budi@student.ac.id');
    expect(response.body.token).toBeDefined();
  });

  it('login berhasil setelah register', async () => {
    const app = createAuthApp(new InMemoryUserRepository(), jwtSecret);
    await request(app).post('/auth/register').send({
      name: 'Siti',
      email: 'siti@student.ac.id',
      password: 'password123',
      nim: '20261002',
      university: 'Universitas Muhammadiyah Karanganyar',
      isUmukaStudent: true
    });

    const response = await request(app).post('/auth/login').send({
      email: 'siti@student.ac.id',
      password: 'password123',
    });

    expect(response.status).toBe(200);
    expect(response.body.user.name).toBe('Siti');
    expect(response.body.token).toBeDefined();
  });

  it('profile membutuhkan token valid', async () => {
    const app = createAuthApp(new InMemoryUserRepository(), jwtSecret);
    const register = await request(app).post('/auth/register').send({
      name: 'Andi',
      email: 'andi@student.ac.id',
      password: 'password123',
      nim: '20261003',
      university: 'Universitas Muhammadiyah Karanganyar',
      isUmukaStudent: true
    });

    const response = await request(app)
      .get('/auth/profile')
      .set('Authorization', `Bearer ${register.body.token}`);

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe('andi@student.ac.id');
  });
});
