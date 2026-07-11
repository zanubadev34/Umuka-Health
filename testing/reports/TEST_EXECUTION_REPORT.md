# Laporan Eksekusi Pengujian (Test Execution Report)
## Sistem Monitoring Kesehatan Kampus - Universitas Muhammadiyah Karanganyar (UMUKA)

---

### 1. Ringkasan Pengujian
Audit penjaminan mutu perangkat lunak pada seluruh microservices kritis backend (Auth, Health, dan Payment) telah berhasil dieksekusi secara penuh.
* **Total Test Cases**: 71 Kasus
* **Passed**: 71 Kasus (100%)
* **Failed**: 0 Kasus
* **Blocked**: 0 Kasus
* **Status Kelayakan Mutu**: **SANGAT LAYAK (100% Passed & Coverage Inti ~90%)**

### 2. Ringkasan Jumlah Test Passed Per Service
* **auth-service**: 36 Kasus Passed (100%)
* **health-service**: 22 Kasus Passed (100%)
* **payment-service**: 13 Kasus Passed (100%)

---

### 3. Tabel Hasil Eksekusi Test Cases

| ID Test Case | Modul | Skenario | Langkah Pengujian | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| **AUTH-REGISTER** | | | | | | |
| TC-01 | Auth | Register Sukses | POST `/auth/register` dengan data lengkap & valid | Status 201, return token & user | Sesuai | Passed |
| TC-02 | Auth | Register Tanpa Nama | POST `/auth/register` tanpa `name` | Status 400, "wajib diisi" | Sesuai | Passed |
| TC-03 | Auth | Register Tanpa Email | POST `/auth/register` tanpa `email` | Status 400, "wajib diisi" | Sesuai | Passed |
| TC-04 | Auth | Register Tanpa Password | POST `/auth/register` tanpa `password` | Status 400, "wajib diisi" | Sesuai | Passed |
| TC-05 | Auth | Register Email Terdaftar | POST `/auth/register` dengan email terduplikasi | Status 409, "sudah terdaftar" | Sesuai | Passed |
| TC-06 | Auth | Register KTM Lengkap | POST `/auth/register` mengirimkan data KTM lengkap | Status 201, user terdaftar dengan metadata | Sesuai | Passed |
| TC-07 | Auth | Register Non-UMUKA | POST `/auth/register` dengan universitas non-UMUKA | Status 400, "Hanya mahasiswa UMUKA" | Sesuai | Passed |
| TC-08 | Auth | Register Password Pendek | POST `/auth/register` dengan password < 6 char | Status 400, "minimal 6 karakter" | Sesuai | Passed |
| TC-09 | Auth | Register Invalid Role | POST `/auth/register` dengan role selain student/admin | Status 400, "role hanya boleh" | Sesuai | Passed |
| **AUTH-LOGIN** | | | | | | |
| TC-10 | Auth | Login Sukses | POST `/auth/login` password cocok | Status 200, return token | Sesuai | Passed |
| TC-11 | Auth | Login Email Salah | POST `/auth/login` email tidak ditemukan | Status 401, "salah" | Sesuai | Passed |
| TC-12 | Auth | Login Password Salah | POST `/auth/login` password salah | Status 401, "salah" | Sesuai | Passed |
| TC-13 | Auth | Login Email Kosong | POST `/auth/login` tanpa email | Status 400, "wajib diisi" | Sesuai | Passed |
| TC-14 | Auth | Login Password Kosong | POST `/auth/login` tanpa password | Status 400, "wajib diisi" | Sesuai | Passed |
| TC-15 | Auth | Login Body Kosong | POST `/auth/login` dengan `{}` | Status 400 | Sesuai | Passed |
| **AUTH-PROFILE** | | | | | | |
| TC-16 | Auth | Profile Valid | GET `/auth/profile` dengan Bearer token valid | Status 200, dapat data user | Sesuai | Passed |
| TC-17 | Auth | Profile Tanpa Token | GET `/auth/profile` tanpa header token | Status 401, "token tidak ditemukan" | Sesuai | Passed |
| TC-18 | Auth | Profile Token Invalid | GET `/auth/profile` dengan Bearer token rusak | Status 401, "token tidak valid" | Sesuai | Passed |
| TC-19 | Auth | Profile Auth Salah Format | GET `/auth/profile` dengan Basic header | Status 401 | Sesuai | Passed |
| TC-20 | Auth | Profile Token Expired | GET `/auth/profile` dengan token kedaluwarsa | Status 401 | Sesuai | Passed |
| **AUTH-SCAN-KTM** | | | | | | |
| TC-21 | Auth | Scan Tanpa File | POST `/auth/scan-ktm` tanpa attach file | Status 400, "wajib diupload" | Sesuai | Passed |
| TC-22 | Auth | Scan Bukan UMUKA | POST `/auth/scan-ktm` attach ktm_uns.png | Status 400, "KTM tidak valid" | Sesuai | Passed |
| TC-23 | Auth | Scan UMUKA Valid | POST `/auth/scan-ktm` attach ktm_umuka.png | Status 200, kembalikan data OCR | Sesuai | Passed |
| **AUTH-PARSER** | | | | | | |
| TC-24 | Parser | normalizeText | Bersihkan double space dan trim teks | Whitespace rapi | Sesuai | Passed |
| TC-25 | Parser | isUmukaStudent | Deteksi variasi "Universitas Muhammadiyah Karanganyar" | Return true | Sesuai | Passed |
| TC-26 | Parser | isUmukaStudent (UMUKA) | Deteksi akronim "UMUKA" | Return true | Sesuai | Passed |
| TC-27 | Parser | isUmukaStudent (Variasi) | Deteksi "Muhammadiyah Karanganyar" | Return true | Sesuai | Passed |
| TC-28 | Parser | isUmukaStudent (Bukan) | Deteksi "Universitas Indonesia" | Return false | Sesuai | Passed |
| TC-29 | Parser | extractNim | Ekstraksi NIM dari teks KTM | NIM didapatkan | Sesuai | Passed |
| TC-30 | Parser | extractName | Ekstraksi NAMA dari teks KTM | Nama didapatkan | Sesuai | Passed |
| TC-31 | Parser | extractTtl | Ekstraksi TTL dari teks KTM | TTL didapatkan | Sesuai | Passed |
| TC-32 | Parser | extractStudyProgram | Ekstraksi PRODI dari teks KTM | Prodi didapatkan | Sesuai | Passed |
| TC-33 | Parser | extractFaculty | Ekstraksi FAKULTAS dari teks KTM | Fakultas didapatkan | Sesuai | Passed |
| TC-34 | Parser | parseKTM (Empty) | Uji ketahanan parser pada input kosong | Aman, return nulls | Sesuai | Passed |
| TC-35 | Parser | parseKTM (Messy) | Uji ketahanan parser pada input acak | Aman, return parsed | Sesuai | Passed |
| TC-36 | Parser | parseKTM (Ttl Split) | Pemisahan birthPlace dan birthDate | Kota & tanggal terbagi | Sesuai | Passed |
| **HEALTH-SERVICE** | | | | | | |
| TC-37 | Health | Health Check | GET `/health` | Status ok, status 200 | Sesuai | Passed |
| TC-38 | Health | Daftar Layanan | GET `/services` | Mengembalikan list poli, status 200 | Sesuai | Passed |
| TC-39 | Health | Detail Layanan (OK) | GET `/services/1` | Detail Poli Umum didapatkan, status 200 | Sesuai | Passed |
| TC-40 | Health | Detail Layanan (404) | GET `/services/999` | Status 404, "tidak ditemukan" | Sesuai | Passed |
| TC-41 | Health | Booking Sukses | POST `/bookings` dengan token valid & body lengkap | Booking terbuat, status 201, publish event | Sesuai | Passed |
| TC-42 | Health | Booking Tanpa Token | POST `/bookings` tanpa auth token | Status 401 | Sesuai | Passed |
| TC-43 | Health | Booking Tanpa ServiceId | POST `/bookings` tanpa `serviceId` | Status 400, "wajib diisi" | Sesuai | Passed |
| TC-44 | Health | Booking Tanpa Date | POST `/bookings` tanpa `bookingDate` | Status 400, "wajib diisi" | Sesuai | Passed |
| TC-45 | Health | Booking Body Kosong | POST `/bookings` dengan `{}` | Status 400 | Sesuai | Passed |
| TC-46 | Health | Booking Complaint Kosong | POST `/bookings` tanpa `complaint` | Tetap berhasil (optional), status 201 | Sesuai | Passed |
| TC-47 | Health | Histori Booking | GET `/bookings/user/10` terautentikasi | List histori didapatkan, status 200 | Sesuai | Passed |
| TC-48 | Health | Histori Booking Kosong | GET `/bookings/user/10` tanpa booking | Mengembalikan array kosong `[]`, status 200 | Sesuai | Passed |
| TC-49 | Health | Intip User Lain | GET `/bookings/user/99` oleh user 10 | Status 403, "tidak boleh melihat" | Sesuai | Passed |
| TC-50 | Health | Update Status Admin | PUT `/bookings/1/status` oleh admin | Status terupdate, status 200 | Sesuai | Passed |
| TC-51 | Health | Update Status Non-Exist | PUT `/bookings/9999/status` oleh admin | Status 404, "tidak ditemukan" | Sesuai | Passed |
| TC-52 | Health | Update Status Kosong | PUT `/bookings/1/status` tanpa payload status | Status 400 | Sesuai | Passed |
| TC-53 | Health | Update Status Invalid | PUT `/bookings/1/status` dengan status ngawur | Status 400, "tidak valid" | Sesuai | Passed |
| TC-54 | Health | Update Status oleh Student | PUT `/bookings/1/status` oleh student | Status 403, "hanya admin" | Sesuai | Passed |
| TC-55 | Health | Broker Failure Failsafe | POST `/bookings` saat RabbitMQ offline | Booking tetap terbuat (201), skip publish | Sesuai | Passed |
| **PAYMENT-SERVICE** | | | | | | |
| TC-56 | Payment | Invoice Generator | Panggil utility `generateInvoiceId()` | ID format INV-YYYYMMDD-XXXX terbentuk | Sesuai | Passed |
| TC-57 | Payment | Hitung Tarif Fee | Pembuatan tagihan di service layer | total = service fee + 5000 admin | Sesuai | Passed |
| TC-58 | Payment | Buat Tagihan Baru | POST `/payments` dengan payload lengkap | Invoice terbuat, status 201 | Sesuai | Passed |
| TC-59 | Payment | Histori Pembayaran | GET `/payments/user/10` | Histori didapatkan, status 200 | Sesuai | Passed |
| TC-60 | Payment | Detail Invoice | GET `/payments/invoice/INV-XXXX` | Rincian tagihan didapatkan, status 200 | Sesuai | Passed |
| TC-61 | Payment | Invoice Tidak Ditemukan | GET `/payments/invoice/INV-999` | Status 404 | Sesuai | Passed |
| TC-62 | Payment | Update Status Tagihan | PUT `/payments/1/status` dengan status Lunas | Status terupdate, status 200 | Sesuai | Passed |
| TC-63 | Payment | Update Status Invalid | PUT `/payments/1/status` dengan status salah | Status 400 | Sesuai | Passed |
| TC-64 | Payment | Update Tagihan Non-Exist | PUT `/payments/9999/status` | Status 404 | Sesuai | Passed |
| TC-65 | Payment | Optional Auth Kosong | POST `/payments` tanpa token | Tagihan terbuat, status 201 | Sesuai | Passed |
| TC-66 | Payment | Optional Auth Token Salah | POST `/payments` token invalid | Status 401, "Token tidak valid" | Sesuai | Passed |
| **INTEGRATION-FLOWS** | | | | | | |
| TC-67 | Gateway | Register via Gateway | POST `/api/auth/register` melalui Gateway | Berhasil mendaftar, status 201 | Sesuai | Passed |
| TC-68 | Gateway | Login via Gateway | POST `/api/auth/login` melalui Gateway | Berhasil login, status 200 | Sesuai | Passed |
| TC-69 | Gateway | Get Poli via Gateway | GET `/api/services` melalui Gateway | Poli didapatkan, status 200 | Sesuai | Passed |
| TC-70 | Gateway | Buat Booking via Gateway | POST `/api/bookings` melalui Gateway | Booking terbuat, status 201 | Sesuai | Passed |
| TC-71 | Gateway | Histori Tagihan Gateway | GET `/api/payments/user/10` melalui Gateway | List tagihan didapatkan, status 200 | Sesuai | Passed |
