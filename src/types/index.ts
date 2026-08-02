export type { Student } from "./student";
export type { Owner } from "./owner";
export type { Property } from "./property";
export type { Room } from "./room";
export type { Booking, BookingStatus, PaymentStatus } from "./booking";
export type { Payment, PaymentMethod, PaymentTxStatus } from "./payment";
export type { Complaint, ComplaintStatus } from "./complaint";

/** Firestore-only models */

export interface ChatRoom {
  id: string;
  bookingId: string;
  members: string[];
  lastMessage?: string;
  lastMessageAt?: Date;
  createdAt: Date;
}

export interface ChatMessage {
  id: string;
  chatRoomId: string;
  senderId: string;
  text: string;
  imageUrl?: string;
  read: boolean;
  createdAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: "booking" | "payment" | "chat" | "system";
  read: boolean;
  data?: Record<string, string>;
  createdAt: Date;
}

export interface Review {
  id: string;
  propertyId: string;
  studentId: string;
  rating: number;
  comment: string;
  createdAt: Date;
}

export interface Favorite {
  id: string;
  userId: string;
  propertyId: string;
  createdAt: Date;
}

export type UserRole = "student" | "owner" | "admin";

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone?: string;
  photoURL?: string;
  role: UserRole;
  createdAt: Date;
}
