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
  runTransaction,
  type Unsubscribe,
} from "firebase/firestore";
import { auth, db } from "../config/firebase";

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

// Create a new room booking in Firestore (using Transaction to prevent overbooking)
export async function createBooking(data: Omit<BookingData, "id" | "createdAt">): Promise<string> {
  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error("User must be authenticated to create a booking.");
  }
  if (data.studentId !== currentUser.uid) {
    throw new Error("Security Violation: Cannot create a booking for another user.");
  }
  if (data.rent < 0 || data.deposit < 0 || data.totalPaid < 0) {
    throw new Error("Invalid Input: Payment amounts cannot be negative.");
  }

  if (data.roomId) {
    const roomRef = doc(db, "rooms", data.roomId);
    const newBookingRef = doc(collection(db, BOOKINGS_COLLECTION));

    await runTransaction(db, async (transaction) => {
      const roomSnap = await transaction.get(roomRef);
      if (roomSnap.exists()) {
        const roomData = roomSnap.data();
        if (roomData.available === false) {
          throw new Error("This room category is currently unavailable.");
        }
        const capacity = Number(roomData.capacity) || 1;
        const occupied = Number(roomData.occupied) || 0;
        if (occupied >= capacity) {
          throw new Error("This room category is fully booked.");
        }
        const newOccupied = occupied + 1;
        transaction.update(roomRef, {
          occupied: newOccupied,
          available: newOccupied < capacity,
        });
      }

      transaction.set(newBookingRef, {
        ...data,
        studentId: currentUser.uid,
        status: data.status || "confirmed",
        createdAt: serverTimestamp(),
      });
    });

    return newBookingRef.id;
  }

  const ref = await addDoc(collection(db, BOOKINGS_COLLECTION), {
    ...data,
    studentId: currentUser.uid,
    status: data.status || "confirmed",
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

const DELETED_BOOKINGS_KEY = "cs_deleted_booking_ids";

function getDeletedBookingIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_BOOKINGS_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

// Get student bookings (Real-Time)
export function onUserBookings(studentId: string, callback: (bookings: BookingData[]) => void): Unsubscribe {
  const q = query(collection(db, BOOKINGS_COLLECTION), where("studentId", "==", studentId));
  return onSnapshot(q, (snap) => {
    const deletedIds = getDeletedBookingIds();
    const list = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as BookingData)
      .filter((b) => !deletedIds.has(b.id || ""));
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
    const deletedIds = getDeletedBookingIds();
    if (deletedIds.has(id)) return null;
    const snap = await getDoc(doc(db, BOOKINGS_COLLECTION, id));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as BookingData;
    }
    return null;
  } catch {
    return null;
  }
}

// Listen to bookings for a specific set of hostel IDs (Owner Dashboard)
// Firestore rules require booking reads to be scoped to the student or hostel owner.
export function onOwnerBookings(
  hostelIds: string[],
  callback: (bookings: BookingData[]) => void
): Unsubscribe {
  if (hostelIds.length === 0) {
    callback([]);
    return () => {};
  }

  // Firestore "in" queries support up to 30 values
  const chunks: string[][] = [];
  for (let i = 0; i < hostelIds.length; i += 30) {
    chunks.push(hostelIds.slice(i, i + 30));
  }

  const unsubscribers: Unsubscribe[] = [];
  const resultMap = new Map<string, BookingData[]>();

  const mergeAndNotify = () => {
    const all = Array.from(resultMap.values()).flat();
    const deletedIds = getDeletedBookingIds();
    const filtered = all.filter((b) => !deletedIds.has(b.id || ""));
    filtered.sort((a, b) => {
      const tA = (a.createdAt as { seconds?: number })?.seconds || 0;
      const tB = (b.createdAt as { seconds?: number })?.seconds || 0;
      return tB - tA;
    });
    callback(filtered);
  };

  chunks.forEach((chunk, idx) => {
    const q = query(
      collection(db, BOOKINGS_COLLECTION),
      where("hostelId", "in", chunk)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        resultMap.set(String(idx), snap.docs.map((d) => ({ id: d.id, ...d.data() }) as BookingData));
        mergeAndNotify();
      },
      (err) => {
        console.warn("onOwnerBookings error:", err);
        resultMap.set(String(idx), []);
        mergeAndNotify();
      }
    );
    unsubscribers.push(unsub);
  });

  return () => unsubscribers.forEach((u) => u());
}

// Listen to all bookings (Admin only — requires admin custom claim)
export function onAllBookings(callback: (bookings: BookingData[]) => void): Unsubscribe {
  try {
    const q = query(collection(db, BOOKINGS_COLLECTION));
    return onSnapshot(q, (snap) => {
      const deletedIds = getDeletedBookingIds();
      const list = snap.docs
        .map((d) => ({ id: d.id, ...d.data() }) as BookingData)
        .filter((b) => !deletedIds.has(b.id || ""));
      callback(list);
    }, (err) => {
      console.warn("onAllBookings error (requires admin claim):", err);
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
      await deleteBooking(id);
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
    const deletedIds = getDeletedBookingIds();
    deletedIds.add(id);
    localStorage.setItem(DELETED_BOOKINGS_KEY, JSON.stringify(Array.from(deletedIds)));

    const ref = doc(db, BOOKINGS_COLLECTION, id);
    await deleteDoc(ref);
  } catch (err) {
    console.warn("Error deleting booking:", err);
  }
}

