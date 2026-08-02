export type ComplaintStatus = "Open" | "InProgress" | "Resolved" | "Closed";

export interface Complaint {
  id: string;
  bookingId: string;
  studentId: string;
  ownerId: string;
  subject: string;
  description: string;
  status: ComplaintStatus;
  createdAt: Date;
  resolvedAt?: Date;
}
