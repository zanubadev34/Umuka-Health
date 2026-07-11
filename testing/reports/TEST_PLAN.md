# Dokumen Rencana Pengujian (Test Plan)
## Sistem Monitoring Kesehatan Kampus - Universitas Muhammadiyah Karanganyar (UMUKA)

---

### 1. Nama Project
* **Nama Sistem**: Campus Health / UMUKA Health Monitoring System
* **Platform**: Microservices Backend (REST API) & Hybrid Mobile Application (Expo Go/React Native)

### 2. Tujuan Pengujian
Dokumen ini disusun untuk merencanakan proses penjaminan mutu perangkat lunak pada sistem monitoring kesehatan UMUKA. Rencana pengujian ini dirancang untuk:
* Memastikan fungsionalitas utama backend (autentikasi mahasiswa, pemindaian KTM secara OCR, alur pemesanan poli, dan pengelolaan invoice pembayaran) berjalan dengan benar.
* Memastikan kualitas kode mencapai batas minimal coverage yang telah ditentukan (minimum 70%).
* Memverifikasi alur integrasi antar-layanan (microservices) melalui API Gateway.
* Menyediakan panduan pengujian otomatis antarmuka pengguna (UI Automation) pada aplikasi mobile.

### 3. Ruang Lingkup Pengujian
Pengujian mencakup bagian-bagian berikut dari arsitektur perangkat lunak:
* **Layanan REST API (Backend)**:
  * `auth-service` (Registrasi mahasiswa baru dengan scan KTM, login mahasiswa, validasi verifikasi instansi).
  * `health-service` (Pencarian Poli, pembuatan booking jadwal pemeriksaan, pengambilan histori).
  * `payment-service` (Pembuatan invoice pembayaran, perhitungan service fee, pembaruan status pembayaran).
  * `api-gateway` (Penyaluran route/proxy data dari client mobile ke masing-masing microservice).
* **Aplikasi Mobile (`mobile-app`)**:
  * Pendaftaran dengan pilihan Ambil Foto dari Kamera dan Unggah Galeri.
  * Tampilan Dashboard Frutiger Aero dan daftar histori pembayaran/pemeriksaan.

### 4. Komponen yang Diuji
1. Modul Autentikasi dan OCR KTM (Auth API).
2. Modul Pembuatan Janji Temu dan Layanan Medis (Health API).
3. Modul Tagihan, Invoice, dan Status Pembayaran (Payment API).
4. Penyaluran Alamat Endpoint (Gateway Proxy).

### 5. Strategi Pengujian
Strategi pengujian didasarkan pada pendekatan bertingkat (V-Model/Agile Testing Pyramid):
* **Unit Testing (White Box)**: Dilakukan di tingkat modul kode menggunakan Jest. Fokus pada fungsi logika, error handling, dan response model tanpa menyentuh koneksi database asli (menggunakan mock repository).
* **Integration Testing (Grey Box)**: Dilakukan untuk menguji integrasi REST API antar-layanan melalui API Gateway. Panggilan API nyata dikirimkan ke server lokal gateway.
* **UI Automation Testing (Black Box)**: Menggunakan Appium dan Robot Framework untuk mensimulasikan interaksi nyata user pada handphone emulator.

### 6. Jenis Pengujian
* **Unit Testing**: Pengujian logika fungsional internal di tingkat server node.js.
* **Integration Testing**: Pengujian integrasi fungsional REST API endpoint.
* **UI Automation Testing**: Pengujian fungsionalitas UI berdasar kasus penggunaan.

### 7. Tools yang Digunakan
* **Unit & Integration Test Runner**: Jest
* **HTTP Assertions (API Calls)**: Supertest
* **UI Automation Drivers**: Appium / WebdriverIO & Robot Framework
* **OCR Library**: Tesseract.js (Bypass test mode diaktifkan di test env)
* **Code Coverage Engine**: Istanbul (Bawaan Jest)

### 8. Lingkungan Pengujian (Test Environment)
* **Sistem Operasi**: Windows 11
* **Node.js**: v20+
* **Database**: PostgreSQL (Neon Server) / In-Memory Mock database untuk Unit Test
* **Gateway URL**: `http://localhost:4000`

### 9. Skenario Pengujian Utama
1. Registrasi mahasiswa UMUKA dengan file foto KTM valid.
2. Penolakan registrasi dari KTM non-UMUKA (UNS/palsu).
3. Login mahasiswa dengan kata sandi yang sesuai.
4. Pemesanan jadwal poli klinik baru.
5. Pembuatan struk tagihan invoice pembayaran baru.
6. Pembaruan status billing pembayaran invoice dari menunggu menjadi lunas.

### 10. Kriteria Masuk (Entry Criteria)
* Semua kode microservices backend berhasil dikompilasi tanpa syntax error.
* Konfigurasi testing suite Jest dan monorepo package.json selesai dibuat.

### 11. Kriteria Keluar (Exit Criteria)
* Seluruh test case unit dan integration lulus (100% Passed).
* Nilai code coverage global minimal mencapai 70%.

### 12. Risiko Pengujian
* **Jaringan**: Proses OCR Tesseract yang mengunduh dataset bahasa secara online. Solusi: Melakukan bypass mock OCR teks di mode test.
* **Database State**: Test case integration yang menulis ke database asli dapat merusak data. Solusi: Menggunakan database uji terpisah atau id transaksi unik (timestamped).

### 13. Jadwal Pengujian
* Pengujian dilaksanakan secara berkelanjutan (Continuous Integration) sebelum proses deploy ke production bundle.
