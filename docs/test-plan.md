# Test Plan

## Tujuan Pengujian

Pengujian dilakukan untuk memastikan sistem berjalan sesuai kebutuhan fungsional dan memenuhi aspek penjaminan mutu perangkat lunak secara otomatis.

## Jenis Pengujian

| Jenis Testing | Target | Tools |
|---|---|---|
| Unit Testing | Fungsi internal service | Jest |
| Integration Testing | Alur antar endpoint/service | Jest + Supertest |
| API Testing | Endpoint API Gateway | Robot Framework |
| UI Automation | Alur mobile app | Appium + Robot Framework |
| Coverage Analysis | Cakupan kode minimal 70% | Jest Coverage |

## Skenario Utama

| ID | Skenario | Ekspektasi |
|---|---|---|
| TC001 | Register user baru | User berhasil dibuat dan token dikembalikan |
| TC002 | Login user | User memperoleh JWT |
| TC003 | Melihat daftar layanan | Sistem menampilkan layanan kampus |
| TC004 | Membuat booking | Booking tersimpan dan event dikirim |
| TC005 | Melihat riwayat booking | User melihat data booking miliknya |
| TC006 | Membaca notifikasi | Notifikasi booking ditampilkan |
| TC007 | Update status booking oleh admin | Status booking berubah |

## Target Coverage

Target code coverage minimal adalah 70% sesuai kebutuhan tugas Quality Assurance.
