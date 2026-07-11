import { Pool } from 'pg';
import { Booking, BookingStatus, CampusService, CompleteBookingInput, HealthRepository } from '../types';

export class PgHealthRepository implements HealthRepository {
  constructor(private readonly pool: Pool) {}

  async init(): Promise<void> {
    await this.pool.query(`
      CREATE TABLE IF NOT EXISTS campus_services (
        id SERIAL PRIMARY KEY,
        name VARCHAR(120) NOT NULL,
        description TEXT NOT NULL,
        operational_hours VARCHAR(120) NOT NULL
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER NOT NULL,
        service_id INTEGER NOT NULL REFERENCES campus_services(id),
        complaint TEXT NOT NULL,
        booking_date TIMESTAMP NOT NULL,
        status VARCHAR(30) NOT NULL DEFAULT 'menunggu',
        created_at TIMESTAMP NOT NULL DEFAULT NOW()
      );
    `);

    // Tambah kolom data medis (diisi admin)
    const medicalColumns = [
      { name: 'diagnosis', type: 'TEXT' },
      { name: 'disease_description', type: 'TEXT' },
      { name: 'medicine', type: 'TEXT' },
      { name: 'total_fee', type: 'INTEGER' },
    ];
    for (const col of medicalColumns) {
      try {
        await this.pool.query(`ALTER TABLE bookings ADD COLUMN IF NOT EXISTS ${col.name} ${col.type}`);
      } catch (err) {
        console.warn(`[DB Warning] Failed adding column ${col.name}:`, err);
      }
    }

    const count = await this.pool.query('SELECT COUNT(*)::int AS total FROM campus_services');
    if (count.rows[0].total < 8) {
      try {
        await this.pool.query('DELETE FROM bookings');
        await this.pool.query('DELETE FROM campus_services');
        await this.pool.query(`
          INSERT INTO campus_services (id, name, description, operational_hours) VALUES
          (1, 'Poli Umum', 'Pemeriksaan kesehatan umum dan konsultasi awal', '08:00 - 15:00'),
          (2, 'Poli Gigi', 'Pemeriksaan dan perawatan kesehatan gigi', '08:00 - 15:00'),
          (3, 'Poli Mata', 'Pemeriksaan tajam penglihatan dan kesehatan mata', '08:00 - 15:00'),
          (4, 'Poli THT', 'Pemeriksaan telinga, hidung, dan tenggorokan', '08:00 - 15:00'),
          (5, 'Poli Kesehatan Mental', 'Konseling dan layanan psikologis mahasiswa', '08:00 - 15:00'),
          (6, 'Poli Gizi', 'Konsultasi nutrisi dan pola makan sehat', '08:00 - 15:00'),
          (7, 'Poli Fisioterapi', 'Terapi pemulihan gerak dan rehabilitasi', '08:00 - 15:00'),
          (8, 'Poli Vaksinasi', 'Layanan vaksinasi dan imunisasi', '08:00 - 15:00')
        `);
        console.log('[DB Seed] 8 poli layanan berhasil didaftarkan di database.');
      } catch (err: any) {
        console.warn('[DB Warning] Gagal melakukan seeding poli layanan:', err.message);
      }
    }
  }

  async listServices(): Promise<CampusService[]> {
    const result = await this.pool.query('SELECT id, name, description, operational_hours FROM campus_services ORDER BY id ASC');
    return result.rows.map(this.mapService);
  }

  async findServiceById(id: number): Promise<CampusService | null> {
    const result = await this.pool.query('SELECT id, name, description, operational_hours FROM campus_services WHERE id = $1', [id]);
    return result.rows[0] ? this.mapService(result.rows[0]) : null;
  }

  async createBooking(input: { userId: number; serviceId: number; complaint: string; bookingDate: string }): Promise<Booking> {
    const result = await this.pool.query(
      `INSERT INTO bookings (user_id, service_id, complaint, booking_date)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id, service_id, complaint, booking_date, status, created_at`,
      [input.userId, input.serviceId, input.complaint, input.bookingDate]
    );
    return this.mapBooking(result.rows[0]);
  }

  async listBookingsByUser(userId: number): Promise<Booking[]> {
    const result = await this.pool.query(
      `SELECT id, user_id, service_id, complaint, booking_date, status, created_at, diagnosis, disease_description, medicine, total_fee
       FROM bookings WHERE user_id = $1 ORDER BY created_at DESC`,
      [userId]
    );
    return result.rows.map(this.mapBooking);
  }

  async updateBookingStatus(id: number, status: BookingStatus): Promise<Booking | null> {
    const result = await this.pool.query(
      `UPDATE bookings SET status = $1 WHERE id = $2
       RETURNING id, user_id, service_id, complaint, booking_date, status, created_at, diagnosis, disease_description, medicine, total_fee`,
      [status, id]
    );
    return result.rows[0] ? this.mapBooking(result.rows[0]) : null;
  }

  async listAllBookings(): Promise<Booking[]> {
    const result = await this.pool.query(
      `SELECT id, user_id, service_id, complaint, booking_date, status, created_at, diagnosis, disease_description, medicine, total_fee
       FROM bookings ORDER BY created_at DESC`
    );
    return result.rows.map(this.mapBooking);
  }

  async completeBooking(id: number, data: CompleteBookingInput): Promise<Booking | null> {
    const result = await this.pool.query(
      `UPDATE bookings SET status = 'selesai', diagnosis = $1, disease_description = $2, medicine = $3, total_fee = $4
       WHERE id = $5
       RETURNING id, user_id, service_id, complaint, booking_date, status, created_at, diagnosis, disease_description, medicine, total_fee`,
      [data.diagnosis, data.diseaseDescription, data.medicine, data.totalFee, id]
    );
    return result.rows[0] ? this.mapBooking(result.rows[0]) : null;
  }

  async deleteAllBookingsByUser(userId: number): Promise<void> {
    await this.pool.query(
      'DELETE FROM bookings WHERE user_id = $1',
      [userId]
    );
  }

  private mapService(row: any): CampusService {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      operationalHours: row.operational_hours,
    };
  }

  private mapBooking(row: any): Booking {
    return {
      id: row.id,
      userId: row.user_id,
      serviceId: row.service_id,
      complaint: row.complaint,
      bookingDate: row.booking_date?.toISOString?.() ?? String(row.booking_date),
      status: row.status,
      createdAt: row.created_at?.toISOString?.() ?? String(row.created_at),
      diagnosis: row.diagnosis || undefined,
      diseaseDescription: row.disease_description || undefined,
      medicine: row.medicine || undefined,
      totalFee: row.total_fee != null ? Number(row.total_fee) : undefined,
    };
  }
}
