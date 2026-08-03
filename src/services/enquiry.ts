import {
  collection,
  addDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  updateDoc,
  doc,
  serverTimestamp,
  type Timestamp,
} from "firebase/firestore";
import { db } from "../config/firebase";

export interface EnquiryData {
  id?: string;
  hostelId: string;
  hostelTitle: string;
  ownerId: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  studentPhone: string;
  preferredMoveInDate: string;
  sharingType: string;
  message: string;
  status: "pending" | "replied" | "closed";
  createdAt?: Timestamp | Date;
}

// 1. Submit a new room enquiry (Student -> Owner)
export async function createEnquiry(data: Omit<EnquiryData, "id" | "status" | "createdAt">) {
  const ref = collection(db, "enquiries");
  const docRef = await addDoc(ref, {
    ...data,
    status: "pending",
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

// 2. Listen for enquiries received by a Hostel Owner
export function onOwnerEnquiries(ownerId: string, callback: (enquiries: EnquiryData[]) => void) {
  const q = query(
    collection(db, "enquiries"),
    where("ownerId", "==", ownerId),
    orderBy("createdAt", "desc")
  );

  return onSnapshot(q, (snapshot) => {
    const list: EnquiryData[] = snapshot.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnquiryData, "id">),
    }));
    callback(list);
  });
}

// 3. Listen for enquiries submitted by a Student
export function onStudentEnquiries(studentId: string, callback: (enquiries: EnquiryData[]) => void) {
  const q = query(
    collection(db, "enquiries"),
    where("studentId", "==", studentId),
    orderBy("createdAt", "desc")
  );

  return onSnapshot(q, (snapshot) => {
    const list: EnquiryData[] = snapshot.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<EnquiryData, "id">),
    }));
    callback(list);
  });
}

// 4. Update enquiry status (Owner -> Replied / Closed)
export async function updateEnquiryStatus(enquiryId: string, status: "pending" | "replied" | "closed") {
  const ref = doc(db, "enquiries", enquiryId);
  await updateDoc(ref, { status });
}
