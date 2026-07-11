const { Pool } = require('pg');

const DATABASE_URL = 'postgresql://neondb_owner:npg_UG6SbR8VyajE@ep-sweet-pond-aoolujl1-pooler.c-2.ap-southeast-1.aws.neon.tech/neondb?sslmode=require';

const pool = new Pool({
  connectionString: DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

async function resetDatabase() {
  console.log('Menghubungkan ke Neon PostgreSQL database...');
  try {
    // Jalankan DROP TABLE untuk semua tabel dengan CASCADE
    console.log('Menghapus seluruh tabel (bookings, campus_services, users, notifications)...');
    await pool.query(`
      DROP TABLE IF EXISTS bookings CASCADE;
      DROP TABLE IF EXISTS campus_services CASCADE;
      DROP TABLE IF EXISTS users CASCADE;
      DROP TABLE IF EXISTS notifications CASCADE;
    `);
    console.log('Semua tabel berhasil dihapus secara total!');
    console.log('\nCatatan: Saat Anda menjalankan ulang backend service (misal dengan docker compose),');
    console.log('tabel-tabel tersebut akan dibuat kembali secara otomatis beserta data default-nya (seeding).');
  } catch (err) {
    console.error('Gagal menghapus database:', err);
  } finally {
    await pool.end();
  }
}

resetDatabase();
