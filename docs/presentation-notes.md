# Catatan Presentasi

## Penjelasan Singkat Proyek

Proyek ini adalah Sistem Layanan Kesehatan Kampus berbasis mobile hybrid yang dikembangkan dengan arsitektur microservices. Sistem terdiri dari Auth Service, Health Service, Notification Service, API Gateway, RabbitMQ, PostgreSQL, dan mobile app React Native.

## Poin yang Harus Dijelaskan

1. Mengapa memakai microservices: agar setiap modul memiliki tanggung jawab terpisah dan lebih mudah dikembangkan.
2. Mengapa memakai API Gateway: agar mobile app cukup mengakses satu pintu utama.
3. Mengapa memakai RabbitMQ: agar notifikasi diproses secara asinkron tanpa menghambat proses booking.
4. Mengapa memakai JWT: untuk autentikasi user secara stateless.
5. Mengapa memakai automated testing: untuk menjamin fungsi utama berjalan sesuai requirement.
6. Mengapa memakai Docker Compose: agar semua service dapat dijalankan konsisten di lingkungan lokal.

## Kalimat Demo

"Pertama, user melakukan register dan login melalui mobile app. Setelah login, sistem memberikan JWT token yang disimpan di offline storage. User kemudian memilih layanan kesehatan dan membuat booking. Booking tersebut diproses oleh Health Service, lalu Health Service mengirim event ke RabbitMQ. Notification Service menerima event tersebut dan menyimpan notifikasi yang dapat dilihat kembali oleh user melalui mobile app."
