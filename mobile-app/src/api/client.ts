import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL, USE_MOCK_API } from '../config';

const MOCK_SERVICES = [
  { id: 1, name: "Poli Umum", description: "Pemeriksaan kesehatan umum dan konsultasi dokter", operationalHours: "Senin - Jumat, 08:00 - 15:00" },
  { id: 2, name: "Poli Gigi", description: "Pemeriksaan dan perawatan kesehatan gigi", operationalHours: "Senin & Rabu, 09:00 - 14:00" },
  { id: 3, name: "Konseling Psikologi", description: "Layanan konseling mental dan psikologi mahasiswa", operationalHours: "Selasa & Kamis, 10:00 - 16:00" }
];

async function getMockUsers() {
  const data = await AsyncStorage.getItem('MOCK_USERS');
  if (data) return JSON.parse(data);
  const defaults = [
    { id: 1, name: 'Budi', email: 'budi@student.ac.id', password: 'password123', role: 'student' }
  ];
  await AsyncStorage.setItem('MOCK_USERS', JSON.stringify(defaults));
  return defaults;
}

async function saveMockUsers(users: any[]) {
  await AsyncStorage.setItem('MOCK_USERS', JSON.stringify(users));
}

async function getMockBookings() {
  const data = await AsyncStorage.getItem('MOCK_BOOKINGS');
  if (data) return JSON.parse(data);
  const defaults = [
    { id: 101, userId: 1, serviceId: 1, complaint: 'Demam tinggi selama 2 hari', bookingDate: new Date(Date.now() + 86400000).toISOString(), status: 'menunggu' }
  ];
  await AsyncStorage.setItem('MOCK_BOOKINGS', JSON.stringify(defaults));
  return defaults;
}

async function saveMockBookings(bookings: any[]) {
  await AsyncStorage.setItem('MOCK_BOOKINGS', JSON.stringify(bookings));
}

async function getMockNotifications() {
  const data = await AsyncStorage.getItem('MOCK_NOTIFICATIONS');
  if (data) return JSON.parse(data);
  const defaults = [
    { id: 201, userId: 1, title: 'Registrasi Berhasil', message: 'Selamat datang di Campus Health! Akun Anda telah berhasil dibuat.', isRead: false, createdAt: new Date().toISOString() }
  ];
  await AsyncStorage.setItem('MOCK_NOTIFICATIONS', JSON.stringify(defaults));
  return defaults;
}

async function saveMockNotifications(notifications: any[]) {
  await AsyncStorage.setItem('MOCK_NOTIFICATIONS', JSON.stringify(notifications));
}

async function handleMockRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  // Simulasikan delay jaringan kecil agar terkesan realistis
  await new Promise((resolve) => setTimeout(resolve, 300));

  if (path === '/auth/login' && options.method === 'POST') {
    const { email, password } = JSON.parse(options.body as string);
    const users = await getMockUsers();
    const user = users.find((u: any) => u.email === email && u.password === password);
    if (!user) {
      throw new Error('Email atau password salah');
    }
    const { password: _, ...safeUser } = user;
    return {
      user: safeUser,
      token: `mock-jwt-token-for-${user.id}`
    } as unknown as T;
  }

  if (path === '/auth/register' && options.method === 'POST') {
    const { name, email, password } = JSON.parse(options.body as string);
    const users = await getMockUsers();
    if (users.some((u: any) => u.email === email)) {
      throw new Error('Email sudah terdaftar');
    }
    const newUser = { id: Date.now(), name, email, password, role: 'student' };
    users.push(newUser);
    await saveMockUsers(users);

    // Otomatis buat notifikasi registrasi berhasil
    const notifications = await getMockNotifications();
    const newNotif = {
      id: Date.now(),
      userId: newUser.id,
      title: 'Registrasi Berhasil',
      message: `Selamat datang ${name}! Akun Anda telah berhasil terdaftar.`,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    notifications.unshift(newNotif);
    await saveMockNotifications(notifications);

    const { password: _, ...safeUser } = newUser;
    return {
      user: safeUser,
      token: `mock-jwt-token-for-${newUser.id}`
    } as unknown as T;
  }

  if (path === '/services') {
    return { services: MOCK_SERVICES } as unknown as T;
  }

  if (path === '/bookings' && options.method === 'POST') {
    const { serviceId, complaint, bookingDate } = JSON.parse(options.body as string);
    const rawUser = await AsyncStorage.getItem('user');
    const loggedInUser = rawUser ? JSON.parse(rawUser) : null;
    const userId = loggedInUser ? loggedInUser.id : 1;

    const bookings = await getMockBookings();
    const newBooking = {
      id: Date.now(),
      userId,
      serviceId: Number(serviceId),
      complaint,
      bookingDate,
      status: 'menunggu'
    };
    bookings.unshift(newBooking);
    await saveMockBookings(bookings);

    // Efek samping: buat notifikasi otomatis
    const service = MOCK_SERVICES.find(s => s.id === Number(serviceId));
    const serviceName = service ? service.name : 'Layanan Kesehatan';
    const notifications = await getMockNotifications();
    const newNotif = {
      id: Date.now() + 1,
      userId,
      title: 'Booking Berhasil',
      message: `Booking untuk ${serviceName} berhasil dibuat dan berstatus menunggu.`,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    notifications.unshift(newNotif);
    await saveMockNotifications(notifications);

    return { booking: newBooking } as unknown as T;
  }

  if (path.startsWith('/bookings/user/')) {
    const userIdStr = path.split('/').pop();
    const userId = userIdStr ? Number(userIdStr) : 1;
    const bookings = await getMockBookings();
    const userBookings = bookings.filter((b: any) => b.userId === userId);
    return { bookings: userBookings } as unknown as T;
  }

  if (path.startsWith('/notifications/user/')) {
    const userIdStr = path.split('/').pop();
    const userId = userIdStr ? Number(userIdStr) : 1;
    const notifications = await getMockNotifications();
    const userNotifications = notifications.filter((n: any) => n.userId === userId);
    return { notifications: userNotifications } as unknown as T;
  }

  if (path.startsWith('/notifications/') && path.endsWith('/read') && options.method === 'PUT') {
    const parts = path.split('/');
    const notifId = Number(parts[parts.length - 2]);
    const notifications = await getMockNotifications();
    const notif = notifications.find((n: any) => n.id === notifId);
    if (notif) {
      notif.isRead = true;
      await saveMockNotifications(notifications);
    }
    return { notification: notif } as unknown as T;
  }

  throw new Error('Endpoint tidak ditemukan di Mock Mode');
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  if (USE_MOCK_API) {
    return handleMockRequest<T>(path, options);
  }

  console.log(`[API REQUEST] URL: ${API_URL}${path}`, {
    method: options.method || 'GET',
    body: options.body ? JSON.parse(options.body as string) : undefined
  });

  const token = await AsyncStorage.getItem('token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  console.log(`[API RESPONSE] URL: ${API_URL}${path} Status: ${response.status}`);

  const data = await response.json().catch(() => ({}));
  console.log(`[API RESPONSE BODY] URL: ${API_URL}${path}`, data);

  if (!response.ok) {
    throw new Error(data.message || 'Terjadi kesalahan request');
  }
  return data as T;
}

