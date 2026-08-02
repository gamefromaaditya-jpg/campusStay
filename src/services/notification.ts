import {
  collection,
  addDoc,
  query,
  where,
  onSnapshot,
  updateDoc,
  doc,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebase";

export interface SystemNotification {
  id?: string;
  userId: string; // Target owner or student ID
  title: string;
  message: string;
  type: "booking" | "payment" | "kyc" | "system";
  read: boolean;
  bookingId?: string;
  studentName?: string;
  studentPhone?: string;
  hostelTitle?: string;
  amount?: number;
  createdAt?: unknown;
}

const NOTIFICATIONS_COLLECTION = "notifications";

// Notify hostel owner when a student pays and books a room
export async function createOwnerBookingNotification(data: {
  ownerId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  hostelTitle: string;
  roomType: string;
  totalPaid: number;
  bookingId: string;
}): Promise<string> {
  const ref = await addDoc(collection(db, NOTIFICATIONS_COLLECTION), {
    userId: data.ownerId,
    title: "🎉 New Room Booking & Payment Received!",
    message: `Student "${data.studentName}" (${data.studentPhone || data.studentEmail}) has paid ₹${data.totalPaid.toLocaleString("en-IN")} for ${data.roomType} room at ${data.hostelTitle}.`,
    type: "booking",
    read: false,
    bookingId: data.bookingId,
    studentName: data.studentName,
    studentPhone: data.studentPhone,
    hostelTitle: data.hostelTitle,
    amount: data.totalPaid,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

// Real-time notification listener for owner
export function onUserNotifications(
  userId: string,
  callback: (notifications: SystemNotification[]) => void
): Unsubscribe {
  const q = query(collection(db, NOTIFICATIONS_COLLECTION), where("userId", "==", userId));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as SystemNotification);
    list.sort((a, b) => {
      const tA = (a.createdAt as { seconds?: number })?.seconds || 0;
      const tB = (b.createdAt as { seconds?: number })?.seconds || 0;
      return tB - tA;
    });
    callback(list);
  });
}

// Mark notification as read
export async function markNotificationAsRead(id: string): Promise<void> {
  await updateDoc(doc(db, NOTIFICATIONS_COLLECTION, id), {
    read: true,
  });
}
