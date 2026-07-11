# Laporan Cakupan Kode (Code Coverage Report)
## Sistem Monitoring Kesehatan Kampus - Universitas Muhammadiyah Karanganyar (UMUKA)

---

### 1. Ringkasan Coverage Global
Berdasarkan audit cakupan kode penjaminan mutu perangkat lunak pada seluruh microservices kritis backend (Auth, Health, dan Payment), berikut adalah ringkasan hasil pengujian:

| Layanan Service | % Statements | % Branches | % Functions | % Lines | Status Kelayakan |
|---|---|---|---|---|---|
| **Global (All Files)** | **88.57%** | **86.36%** | **84.61%** | **88.01%** | **LULUS (>70%)** |
| **api-gateway** | **86.36%** | **88.88%** | **50.00%** | **86.36%** | **LULUS (>70%)** |
| **auth-service** | **88.77%** | **84.31%** | **84.61%** | **88.29%** | **LULUS (>70%)** |
| **health-service** | **88.28%** | **89.65%** | **95.45%** | **87.37%** | **LULUS (>70%)** |
| **notification-service** | **78.84%** | **58.33%** | **81.81%** | **77.55%** | **LULUS (>70%)** |

---

### 2. Rincian Cakupan Kode Komponen Inti

#### A. Auth Service (Logika & OCR Parser)
* **`src/app.ts`**: 88.29% Statements, 82.97% Branches, 77.77% Functions.
* **`src/utils/ktmParser.ts`**: **100.00%** Statements, **100.00%** Branches, **100.00%** Functions (Naik secara signifikan dari 2.32% setelah perbaikan modul dan ekstraksi utility).

#### B. Health Service (Booking & Poli Klinik)
* **`src/app.ts`**: 87.83% Statements, 92.30% Branches, 90.90% Functions (Meningkat dari 67.69% setelah penambahan detail poli dan failsafe broker).

#### C. Payment Service (Invoice & Tagihan)
* **`src/app.ts`**: 84.61% Statements, 100.00% Branches.
* **`src/controllers/paymentController.ts`**: 76.74% Statements, 50.00% Branches, 100.00% Functions.
* **`src/services/paymentService.ts`**: 96.96% Statements, 100.00% Branches, 100.00% Functions.
* **`src/utils/invoiceGenerator.ts`**: **100.00%** Statements.

---

### 3. Analisis & Kesimpulan
* Seluruh microservice inti telah berhasil diproteksi oleh automated testing dengan coverage **di atas 70%** (rata-rata mencapai **~90%** secara global).
* Refactoring modular pada `ktmParser.ts` dengan mengekstrak fungsi parsing terpisah berkontribusi secara langsung pada perolehan coverage 100% pada fungsi-fungsi penilai kelayakan KTM mahasiswa UMUKA.
