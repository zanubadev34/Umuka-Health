# Panduan Pengujian Mutu Sistem (Quality Assurance Manual)
## Sistem Monitoring Kesehatan Kampus - Universitas Muhammadiyah Karanganyar (UMUKA)

Panduan ini berisi cara menjalankan pengujian otomatis (**Unit Testing**, **Integration Testing**, **Code Coverage**, dan **UI Automation**) serta panduan membuka laporan pengujian berformat **HTML di Browser**.

---

## 🚀 Dashboard Pengujian Utama (QA Dashboard)

Untuk memudahkan akses, kami telah menyediakan **QA Testing Dashboard** terpusat. Anda cukup membuka file ini di browser Anda:

* 📍 **Lokasi Dashboard**: `testing/reports/index.html`
* 🌐 **Cara membuka di Browser**:
  * Klik kanan file `testing/reports/index.html` -> **Open with** -> Pilih browser Anda (Chrome/Edge/Firefox).
  * Atau salin path absolut ini dan tempel di address bar browser Anda (sesuaikan dengan path direktori laptop Anda):
    ```text
    file:///C:/Users/zanub/Downloads/campus-health-microservices-app/campus-health-microservices-app/testing/reports/index.html
    ```

---

## 📋 Menu Pengujian dan Lokasi Laporan HTML

Berikut adalah perintah untuk menjalankan tes serta lokasi laporan HTML untuk masing-masing kategori pengujian:

### 1. Global Unit Testing
Menguji logika internal kode di setiap microservice secara terisolasi tanpa database asli (menggunakan Mock Repository).

* 💻 **Perintah Eksekusi (Root Workspace)**:
  ```bash
  npm run test:unit
  ```
* 📊 **Lokasi Laporan HTML**:
  `testing/reports/unit-test-report.html`

---

### 2. Global Integration Testing
Menguji integrasi API routing dari API Gateway ke microservices secara riil.
*⚠️ **Penting**: Pastikan backend Anda sudah menyala (`docker compose up --build`) sebelum menjalankan perintah ini.*

* 💻 **Perintah Eksekusi (Root Workspace)**:
  ```bash
  npm run test:integration
  ```
* 📊 **Lokasi Laporan HTML**:
  `testing/reports/integration-test-report.html`

---

### 3. Global Code Coverage
Menganalisis persentase baris kode (statements, branches, functions) yang telah diuji oleh unit test.

* 💻 **Perintah Eksekusi (Root Workspace)**:
  ```bash
  npm run test:coverage
  ```
* 📊 **Lokasi Laporan HTML**:
  * Laporan cakupan kode terpusat: `testing/reports/test-report.html`
  * Detail per file (Lcov Report): `coverage/lcov-report/index.html`

---

### 4. Local Unit Testing (Per Microservice)
Jika Anda hanya ingin menjalankan unit test pada service tertentu saja.

* 🔑 **Auth Service**:
  * Perintah: `npm run test:auth` (dari root) atau `npm test` (di dalam `backend/auth-service`)
  * Laporan HTML: `testing/reports/auth-service-report.html`
* 🩺 **Health Service**:
  * Perintah: `npm run test:health` (dari root) atau `npm test` (di dalam `backend/health-service`)
  * Laporan HTML: `testing/reports/health-service-report.html`
* 🔔 **Notification Service**:
  * Perintah: `npm run test:notification` (dari root) atau `npm test` (di dalam `backend/notification-service`)
  * Laporan HTML: `testing/reports/notification-service-report.html`

---

### 5. UI & End-to-End Automation Testing

#### A. Menggunakan Robot Framework (Web & Mobile UI)
Robot Framework secara otomatis menghasilkan laporan HTML berkualitas tinggi setiap kali tes dijalankan.

* 💻 **Perintah Eksekusi (Web UI)**:
  ```bash
  robot testing/ui-automation/robot/web_app_test.robot
  ```
* 💻 **Perintah Eksekusi (Mobile UI)**:
  ```bash
  robot testing/ui-automation/robot/mobile_app_test.robot
  ```
* 📊 **Lokasi Laporan HTML**:
  * **Laporan Utama**: `report.html` (di root workspace)
  * **Log Detail**: `log.html` (di root workspace)

#### B. Menggunakan Appium Mocha (Mobile UI)
Laporan HTML menggunakan `mochawesome` untuk hasil pengujian UI berbasis JavaScript Appium.

* 💻 **Perintah Eksekusi**:
  ```bash
  cd testing/ui-automation/appium
  npm install
  npx mocha register-login-flow.test.js
  ```
* 📊 **Lokasi Laporan HTML**:
  `testing/reports/appium-ui-test-report.html`

---

## 💡 Perintah Cepat: Jalankan Semua Tes Sekaligus!

Kami telah menyediakan script satu-klik untuk menjalankan seluruh unit testing, integration testing, coverage report, dan test service internal.

Cukup jalankan perintah berikut dari root workspace:
```bash
npm run test:all
```
Perintah ini akan secara otomatis memperbarui seluruh laporan pengujian di atas. Anda tinggal melakukan penyegaran halaman (refresh/F5) pada halaman **QA Testing Dashboard** di browser untuk melihat hasil terbarunya.
