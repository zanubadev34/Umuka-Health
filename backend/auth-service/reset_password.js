const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: {
    rejectUnauthorized: false
  }
});

async function resetPassword() {
  try {
    const email = 'zanubadevintafanurelian@student.ac.id';
    const newPassword = 'password123';
    
    console.log(`Mengenkripsi password baru...`);
    const saltRounds = 10;
    const hash = await bcrypt.hash(newPassword, saltRounds);
    
    console.log(`Menghubungkan ke database untuk memperbarui password...`);
    const res = await pool.query(
      "UPDATE users SET password_hash = $1 WHERE email = $2 RETURNING id, name, email",
      [hash, email]
    );
    
    if (res.rows.length === 0) {
      console.log(`User dengan email ${email} tidak ditemukan.`);
    } else {
      console.log(`\nPassword untuk user "${res.rows[0].name}" (${res.rows[0].email}) berhasil di-reset menjadi "${newPassword}"!`);
    }
  } catch (err) {
    console.error("Gagal mereset password:", err);
  } finally {
    await pool.end();
  }
}

resetPassword();
