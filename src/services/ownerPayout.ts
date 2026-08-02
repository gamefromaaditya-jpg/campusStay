import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebase";

export interface MonthlyOwnerPayment {
  id?: string;
  ownerId: string;
  hostelId: string;
  hostelTitle: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  month: string; // e.g. "August 2026"
  rentAmount: number;
  depositAmount: number;
  totalPaid: number;
  platformFee: number; // 5% CampusStay Commission
  netOwnerPayout: number; // Rent collected due to owner
  payoutStatus: "pending" | "disbursed_to_owner";
  paymentRef: string;
  paymentMethod: string;
  createdAt?: unknown;
}

const OWNER_PAYOUTS_COLLECTION = "ownerPayouts";

// Log monthly rent payment data for owner financial report
export async function recordMonthlyOwnerPayment(data: {
  ownerId: string;
  hostelId: string;
  hostelTitle: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  rentAmount: number;
  depositAmount: number;
  totalPaid: number;
  paymentRef: string;
  paymentMethod: string;
}): Promise<string> {
  const currentMonth = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const platformFee = Math.round(data.rentAmount * 0.05); // 5% platform fee
  const netOwnerPayout = data.totalPaid - platformFee;

  const record: Omit<MonthlyOwnerPayment, "id" | "createdAt"> = {
    ownerId: data.ownerId,
    hostelId: data.hostelId,
    hostelTitle: data.hostelTitle,
    studentId: data.studentId,
    studentName: data.studentName,
    studentEmail: data.studentEmail,
    studentPhone: data.studentPhone,
    month: currentMonth,
    rentAmount: data.rentAmount,
    depositAmount: data.depositAmount,
    totalPaid: data.totalPaid,
    platformFee,
    netOwnerPayout,
    payoutStatus: "pending",
    paymentRef: data.paymentRef,
    paymentMethod: data.paymentMethod,
  };

  const ref = await addDoc(collection(db, OWNER_PAYOUTS_COLLECTION), {
    ...record,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

// Real-time listener for owner's monthly payment collections
export function onOwnerMonthlyPayments(
  ownerId: string,
  callback: (payments: MonthlyOwnerPayment[]) => void
): Unsubscribe {
  const q = query(collection(db, OWNER_PAYOUTS_COLLECTION), where("ownerId", "==", ownerId));
  return onSnapshot(q, (snap) => {
    const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as MonthlyOwnerPayment);
    list.sort((a, b) => {
      const tA = (a.createdAt as { seconds?: number })?.seconds || 0;
      const tB = (b.createdAt as { seconds?: number })?.seconds || 0;
      return tB - tA;
    });
    callback(list);
  });
}
