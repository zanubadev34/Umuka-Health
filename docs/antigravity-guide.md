# Panduan Menggunakan Source Ini di Antigravity

## 1. Buka Folder Proyek

Buka Antigravity, lalu pilih folder:

```text
campus-health-microservices-app
```

## 2. Minta Antigravity Memahami Proyek

Gunakan prompt:

```text
Tolong baca seluruh struktur proyek ini. Jelaskan fungsi setiap folder dan service dengan ringkas. Jangan mengubah kode terlebih dahulu.
```

## 3. Jalankan Backend

Gunakan terminal Antigravity:

```bash
docker compose up --build
```

## 4. Cek Error Jika Ada

Jika ada error, gunakan prompt:

```text
Saya menjalankan docker compose up --build dan muncul error berikut: [tempel error]. Tolong analisis penyebabnya dan perbaiki file yang relevan tanpa mengubah arsitektur utama.
```

## 5. Jalankan Test

Untuk setiap service:

```bash
cd backend/auth-service
npm install
npm run coverage
```

Lakukan juga untuk:

```bash
cd backend/health-service
npm install
npm run coverage
```

```bash
cd backend/notification-service
npm install
npm run coverage
```

## 6. Jalankan Mobile App

```bash
cd mobile-app
npm install
npm start
```

## 7. Minta Antigravity Membantu Debug Mobile

Prompt:

```text
Mobile app saya gagal terhubung ke API Gateway. Cek file config.ts dan jelaskan URL mana yang harus dipakai untuk web, Android emulator, dan HP fisik.
```
