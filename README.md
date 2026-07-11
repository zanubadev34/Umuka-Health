# Sistem Layanan Kesehatan Kampus Berbasis Hybrid App

Judul akademik:

> Pengembangan Sistem Layanan Publik Terdistribusi Berbasis Hybrid App dengan Penjaminan Mutu Otomatis

Proyek ini adalah contoh implementasi tugas microservices, hybrid mobile app, dan automated testing. Domain yang dipakai adalah **Sistem Layanan Kesehatan Kampus**.

## Komponen Sistem

1. **API Gateway**: pintu masuk utama mobile app ke backend.
2. **Auth Service**: register, login, JWT, dan profil user.
3. **Health Service**: daftar layanan kesehatan dan booking pemeriksaan.
4. **Notification Service**: notifikasi booking berbasis message broker.
5. **Payment Service**: layanan pembayaran tagihan / invoice.
6. **ActiveMQ**: komunikasi asinkron berbasis STOMP dari Health Service ke Notification Service.
7. **PostgreSQL**: database eksternal (Neon Cloud) untuk masing-masing service.
8. **Mobile App**: React Native + TypeScript.
9. **Automated Testing**: Jest, Supertest, Robot Framework, dan template Appium.
10. **Docker Compose**: menjalankan semua backend service secara lokal.

## Struktur Folder

```text
campus-health-microservices-app/
├── backend/
│   ├── api-gateway/
│   ├── auth-service/
│   ├── health-service/
│   ├── notification-service/
│   └── payment-service/
├── mobile-app/
├── testing/
│   ├── api-test/
│   └── ui-test/
├── docs/
├── docker-compose.yml
└── README.md
```

## Cara Menjalankan Backend dengan Docker

Pastikan Docker Desktop sudah aktif.

### 1. Menjalankan Docker Compose

```bash
docker compose up --build
```

Untuk mematikan container:

```bash
docker compose down
```

### 2. Melihat Logs Service Tertentu

Untuk memeriksa jalannya service, Anda bisa melihat logs:

```bash
docker compose logs -f api-gateway
docker compose logs -f health-service
docker compose logs -f notification-service
```

### 3. Verifikasi Health Check & Dashboard

Setelah semua service berjalan, verifikasi endpoint berikut di browser atau API client Anda:

- **API Gateway**: http://localhost:4000/health
- **Auth Service**: http://localhost:4001/health
- **Health Service**: http://localhost:4002/health
- **Notification Service**: http://localhost:4003/health
- **Payment Service**: http://localhost:4004/health
- **ActiveMQ Console**: http://localhost:8161
  - Username: `admin`
  - Password: `admin`

## Endpoint Utama via API Gateway

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/api/auth/register` | Register user |
| POST | `/api/auth/login` | Login user dan memperoleh JWT |
| GET | `/api/auth/profile` | Melihat profil user login |
| GET | `/api/services` | Melihat daftar layanan kesehatan |
| POST | `/api/bookings` | Membuat booking pemeriksaan |
| GET | `/api/bookings/user/:userId` | Melihat riwayat booking |
| PUT | `/api/bookings/:id/status` | Admin mengubah status booking |
| GET | `/api/notifications/user/:userId` | Melihat notifikasi user |
| PUT | `/api/notifications/:id/read` | Menandai notifikasi sudah dibaca |

## Contoh Register

```bash
curl -X POST http://localhost:4000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Budi","email":"budi@student.ac.id","password":"password123","role":"student"}'
```

## Contoh Login

```bash
curl -X POST http://localhost:4000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"budi@student.ac.id","password":"password123"}'
```

Simpan nilai `token`, lalu gunakan untuk endpoint yang membutuhkan login:

```bash
curl http://localhost:4000/api/auth/profile \
  -H "Authorization: Bearer TOKEN_ANDA"
```

## Penjaminan Mutu Otomatis (Automated Testing & Laporan HTML)

Sistem ini dilengkapi dengan sistem pelaporan pengujian berbasis **HTML** yang dapat dibuka langsung di browser.

### 📊 QA Testing Dashboard Utama
Anda dapat memantau dan membuka seluruh laporan pengujian dari satu halaman dashboard terpadu:
* **Lokasi**: [testing/reports/index.html](file:///c:/Users/zanub/Downloads/campus-health-microservices-app/campus-health-microservices-app/testing/reports/index.html) (Buka file ini di Google Chrome/Microsoft Edge/Firefox Anda).

### ⚡ Perintah Cepat Menjalankan Pengujian
Jalankan perintah ini di root workspace untuk mengeksekusi semua test suite (unit, integration, dan coverage) dan memperbarui semua laporan HTML:

```bash
npm run test:all
```

Untuk detail langkah instalasi, cara menjalankan pengujian UI Automation (Robot Framework & Appium), serta lokasi file laporan HTML lengkap lainnya, silakan baca panduan lengkap di:
👉 **[Panduan Pengujian Mutu (README_TESTING.md)](file:///c:/Users/zanub/Downloads/campus-health-microservices-app/campus-health-microservices-app/testing/README_TESTING.md)**

## Menjalankan Mobile App

```bash
cd mobile-app
npm install
npm start
```

Jika memakai Android emulator, ganti `API_URL` pada `mobile-app/src/config.ts` menjadi:

```ts
export const API_URL = 'http://10.0.2.2:4000/api';
```

Jika menjalankan di browser/local, gunakan:

```ts
export const API_URL = 'http://localhost:4000/api';
```

Jika melakukan testing di HP fisik melalui Expo, ganti menjadi IP laptop Anda:

```ts
export const API_URL = 'http://172.20.10.2:4000/api';
```

## Catatan Akademik

Proyek ini memenuhi unsur tugas:

- Minimal 3 microservice.
- Komunikasi REST API.
- API Gateway.
- JWT Authentication.
- Komunikasi asinkron menggunakan ActiveMQ (STOMP protocol).
- Aplikasi mobile hybrid berbasis React Native + TypeScript.
- Offline storage token menggunakan AsyncStorage.
- Automated testing dengan target code coverage minimal 70%.
- Docker Compose untuk deployment lokal.
