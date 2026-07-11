import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useState } from 'react';
import { apiRequest } from '../api/client';
import { API_URL, USE_MOCK_API } from '../config';

type User = {
  id: number;
  name: string;
  email: string;
  role: 'student' | 'admin';
  nim?: string;
  studyProgram?: string;
  faculty?: string;
  university?: string;
  ktmImagePath?: string;
  ttl?: string;
  birthPlace?: string;
  birthDate?: string;
};

type AuthContextValue = {
  user: User | null;
  login: (email: string, password: string) => Promise<User>;
  register: (
    name: string,
    email: string,
    password: string,
    nim: string,
    studyProgram: string,
    faculty: string,
    university: string,
    isUmukaStudent: boolean,
    ktmImagePath?: string,
    ttl?: string,
    birthPlace?: string,
    birthDate?: string
  ) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  async function login(email: string, password: string): Promise<User> {
    let data;
    try {
      console.log("USE_MOCK_API:", USE_MOCK_API);
      console.log("API_URL:", API_URL);
      console.log("LOGIN_URL:", `${API_URL}/auth/login`);
      console.log("LOGIN_EMAIL:", email);

      data = await apiRequest<{ user: User; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });

      console.log("LOGIN_RESPONSE:", data);

      await AsyncStorage.setItem('token', data.token);
      await AsyncStorage.setItem('user', JSON.stringify(data.user));
      setUser(data.user);
      return data.user;
    } catch (error) {
      console.log("LOGIN_ERROR:", error);
      throw error;
    }
  }

  async function register(
    name: string,
    email: string,
    password: string,
    nim: string,
    studyProgram: string,
    faculty: string,
    university: string,
    isUmukaStudent: boolean,
    ktmImagePath?: string,
    ttl?: string,
    birthPlace?: string,
    birthDate?: string
  ) {
    const data = await apiRequest<{ user: User; token: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name,
        email,
        password,
        role: 'student',
        nim,
        studyProgram,
        faculty,
        university,
        isUmukaStudent,
        ktmImagePath,
        ttl,
        birthPlace,
        birthDate,
      }),
    });
    await AsyncStorage.setItem('token', data.token);
    await AsyncStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
  }

  async function logout() {
    // Only clear session data. Per-user data (bookings, payments, notifications)
    // is keyed by email and remains isolated — no data leaks between accounts.
    await AsyncStorage.multiRemove(['token', 'user']);
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider');
  }
  return context;
}
