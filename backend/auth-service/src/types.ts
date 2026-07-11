export type Role = 'student' | 'admin';

export interface User {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
  createdAt: string;
  nim?: string;
  studyProgram?: string;
  faculty?: string;
  university?: string;
  ktmImagePath?: string;
  ttl?: string;
  birthPlace?: string;
  birthDate?: string;
}

export interface SafeUser {
  id: number;
  name: string;
  email: string;
  role: Role;
  nim?: string;
  studyProgram?: string;
  faculty?: string;
  university?: string;
  ktmImagePath?: string;
  ttl?: string;
  birthPlace?: string;
  birthDate?: string;
}

export interface UserRepository {
  init(): Promise<void>;
  create(input: {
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
  }): Promise<User>;
  findByEmail(email: string): Promise<User | null>;
  findById(id: number): Promise<User | null>;
}

export function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    nim: user.nim,
    studyProgram: user.studyProgram,
    faculty: user.faculty,
    university: user.university,
    ktmImagePath: user.ktmImagePath,
    ttl: user.ttl,
    birthPlace: user.birthPlace,
    birthDate: user.birthDate,
  };
}
