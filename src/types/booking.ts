export type BookingStatus = "Pending" | "Approved" | "Rejected" | "Cancelled";
export type PaymentStatus = "Pending" | "Paid" | "Refunded";

export interface Booking {
  id: string;
  studentId: string;
  roomId: string;
  propertyId: string;
  ownerId: string;
  checkIn: Date;
  checkOut?: Date;
  status: BookingStatus;
  paymentStatus: PaymentStatus;
  totalAmount: number;
  createdAt: Date;
  updatedAt: Date;
}
