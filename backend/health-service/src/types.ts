export type Role = 'student' | 'admin';
export type BookingStatus = 'menunggu' | 'diproses' | 'selesai' | 'dibatalkan';

export interface CampusService {
  id: number;
  name: string;
  description: string;
  operationalHours: string;
}

export interface Booking {
  id: number;
  userId: number;
  serviceId: number;
  complaint: string;
  bookingDate: string;
  status: BookingStatus;
  createdAt: string;
  // Data medis (diisi admin saat menyelesaikan booking)
  diagnosis?: string;
  diseaseDescription?: string;
  medicine?: string;
  totalFee?: number;
}

export interface BookingCreatedEvent {
  bookingId: number;
  userId: number;
  serviceId: number;
  status: BookingStatus;
  title: string;
  message: string;
}

export interface CompleteBookingInput {
  diagnosis: string;
  diseaseDescription: string;
  medicine: string;
  totalFee: number;
}

export interface HealthRepository {
  init(): Promise<void>;
  listServices(): Promise<CampusService[]>;
  findServiceById(id: number): Promise<CampusService | null>;
  createBooking(input: { userId: number; serviceId: number; complaint: string; bookingDate: string }): Promise<Booking>;
  listBookingsByUser(userId: number): Promise<Booking[]>;
  listAllBookings(): Promise<Booking[]>;
  updateBookingStatus(id: number, status: BookingStatus): Promise<Booking | null>;
  completeBooking(id: number, data: CompleteBookingInput): Promise<Booking | null>;
  deleteAllBookingsByUser(userId: number): Promise<void>;
}

export interface EventPublisher {
  publishBookingCreated(event: BookingCreatedEvent): Promise<void>;
}
