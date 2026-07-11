# Dokumen Arsitektur Sistem

## Judul

Pengembangan Sistem Layanan Publik Terdistribusi Berbasis Hybrid App dengan Penjaminan Mutu Otomatis.

## Deskripsi Proyek

Sistem ini dikembangkan sebagai aplikasi layanan kesehatan kampus berbasis mobile hybrid. Aplikasi memungkinkan mahasiswa melakukan register, login, melihat daftar layanan kesehatan, membuat booking pemeriksaan, melihat riwayat booking, dan menerima notifikasi.

## Arsitektur Sistem

Sistem memakai arsitektur microservices. Setiap service memiliki tanggung jawab yang spesifik dan database terpisah.

```text
Mobile App
   ↓
API Gateway
   ↓
┌──────────────────────┬──────────────────────┬──────────────────────────┐
│ Auth Service          │ Health Service        │ Notification Service     │
│ Register/Login/JWT    │ Layanan dan Booking   │ Notifikasi User          │
└──────────────────────┴──────────────────────┴──────────────────────────┘
                              ↓
                          RabbitMQ
                              ↓
                    Notification Service
```

## Komponen

### 1. Mobile App

Aplikasi mobile hybrid dibuat menggunakan React Native + TypeScript. Mobile app berkomunikasi dengan backend melalui API Gateway.

### 2. API Gateway

API Gateway menjadi pintu masuk utama. Fungsi utamanya adalah routing request, validasi token awal, dan logging request.

### 3. Auth Service

Auth Service menangani register, login, pembuatan JWT, dan profile user.

### 4. Health Service

Health Service menangani daftar layanan kesehatan dan proses booking pemeriksaan.

### 5. Notification Service

Notification Service menerima event booking dari message broker dan menyimpannya sebagai notifikasi.

### 6. RabbitMQ

RabbitMQ dipakai untuk komunikasi asinkron. Ketika booking dibuat, Health Service mengirim pesan ke queue `booking.created`. Notification Service membaca queue tersebut dan membuat notifikasi.

### 7. Database

Setiap service mempunyai database PostgreSQL sendiri. Pola ini sesuai dengan prinsip database-per-service pada microservices.

## Alur Booking

1. User login melalui Mobile App.
2. Mobile App memperoleh JWT.
3. User memilih layanan kesehatan.
4. Mobile App mengirim request booking ke API Gateway.
5. API Gateway meneruskan ke Health Service.
6. Health Service menyimpan booking.
7. Health Service mengirim event ke RabbitMQ.
8. Notification Service menerima event.
9. Notification Service menyimpan notifikasi.
10. User dapat melihat notifikasi melalui Mobile App.
