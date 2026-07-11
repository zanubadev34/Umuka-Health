export type Role = 'student' | 'admin';

export interface Notification {
  id: number;
  userId: number;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationRepository {
  init(): Promise<void>;
  create(input: { userId: number; title: string; message: string }): Promise<Notification>;
  listByUser(userId: number): Promise<Notification[]>;
  markAsRead(id: number, userId: number): Promise<Notification | null>;
  deleteByUser(userId: number): Promise<void>;
}

export interface BookingCreatedEvent {
  bookingId: number;
  userId: number;
  serviceId: number;
  status: string;
  title: string;
  message: string;
}
