import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebase";

export interface BookingData {
  id?: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  studentGovtIdType?: string;
  studentGovtIdNumber?: string;
  guardianName?: string;
  guardianPhone?: string;
  hostelId: string;
  hostelTitle: string;
  hostelAddress: string;
  hostelCity: string;
  roomId: string;
  roomType: string;
  rent: number;
  deposit: number;
  platformCommission?: number;
  totalPaid: number;
  paymentMethod: "wallet" | "upi" | "card" | "netbanking" | "razorpay";
  paymentRef: string;
  status: "confirmed" | "pending" | "cancelled";
  createdAt?: unknown;
}

const BOOKINGS_COLLECTION = "bookings";

// Create a new room booking in Firestore
export async function createBooking(data: Omit<BookingData, "id" | "createdAt">): Promise<string> {
  const ref = await addDoc(collection(db, BOOKINGS_COLLECTION), {
    ...data,
    status: data.status || "confirmed",
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

// Get student bookings (Real-Time)
export function onUserBookings(studentId: string, callback: (bookings: BookingData[]) => void): Unsubscribe {
  const q = query(collection(db, BOOKINGS_COLLECTION), where("studentId", "==", studentId));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as BookingData);
    list.sort((a, b) => {
      const tA = (a.createdAt as { seconds?: number })?.seconds || 0;
      const tB = (b.createdAt as { seconds?: number })?.seconds || 0;
      return tB - tA;
    });
    callback(list);
  });
}

// Get single booking by ID
export async function getBookingById(id: string): Promise<BookingData | null> {
  try {
    const snap = await getDoc(doc(db, BOOKINGS_COLLECTION, id));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as BookingData;
    }
    return null;
  } catch {
    return null;
  }
}

// Listen to all bookings for Owner / Admin Dashboard
export function onAllBookings(callback: (bookings: BookingData[]) => void): Unsubscribe {
  try {
    const q = query(collection(db, BOOKINGS_COLLECTION));
    return onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as BookingData);
      callback(list);
    }, () => {
      callback([]);
    });
  } catch {
    callback([]);
    return () => {};
  }
}

// Update booking status
export async function updateBookingStatus(id: string, status: "confirmed" | "pending" | "cancelled") {
  try {
    const ref = doc(db, BOOKINGS_COLLECTION, id);
    if (status === "cancelled") {
      await deleteDoc(ref);
    } else {
      await updateDoc(ref, { status });
    }
  } catch (err) {
    console.warn("Error updating booking status:", err);
  }
}

// Delete booking record permanently
export async function deleteBooking(id: string) {
  try {
    const ref = doc(db, BOOKINGS_COLLECTION, id);
    await deleteDoc(ref);
  } catch (err) {
    console.warn("Error deleting booking:", err);
  }
}

