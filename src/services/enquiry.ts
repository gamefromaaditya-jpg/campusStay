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

const LOCAL_ENQUIRIES_KEY = "campusstay_local_enquiries";

function getLocalEnquiries(): EnquiryData[] {
  try {
    const raw = localStorage.getItem(LOCAL_ENQUIRIES_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalEnquiry(enquiry: EnquiryData) {
  try {
    const list = getLocalEnquiries();
    list.unshift(enquiry);
    localStorage.setItem(LOCAL_ENQUIRIES_KEY, JSON.stringify(list));
  } catch {}
}

// 1. Submit a new room enquiry (Student -> Owner)
export async function createEnquiry(data: Omit<EnquiryData, "id" | "status" | "createdAt">) {
  const enquiryItem: EnquiryData = {
    id: "enq_" + Date.now(),
    ...data,
    status: "pending",
    createdAt: new Date(),
  };

  try {
    const ref = collection(db, "enquiries");
    const docRef = await addDoc(ref, {
      ...data,
      status: "pending",
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (err) {
    console.warn("Firestore enquiry add fallback to local storage:", err);
    saveLocalEnquiry(enquiryItem);
    return enquiryItem.id;
  }
}

// 2. Listen for enquiries received by a Hostel Owner
export function onOwnerEnquiries(ownerId: string, callback: (enquiries: EnquiryData[]) => void) {
  try {
    const q = query(
      collection(db, "enquiries"),
      where("ownerId", "==", ownerId),
      orderBy("createdAt", "desc")
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const list: EnquiryData[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EnquiryData, "id">),
        }));
        const localList = getLocalEnquiries().filter((e) => e.ownerId === ownerId);
        callback([...localList, ...list]);
      },
      (err) => {
        console.warn("Firestore onOwnerEnquiries fallback to local storage:", err);
        const localList = getLocalEnquiries().filter((e) => e.ownerId === ownerId);
        callback(localList);
      }
    );
  } catch (err) {
    const localList = getLocalEnquiries().filter((e) => e.ownerId === ownerId);
    callback(localList);
    return () => {};
  }
}

// 3. Listen for enquiries submitted by a Student
export function onStudentEnquiries(studentId: string, callback: (enquiries: EnquiryData[]) => void) {
  try {
    const q = query(
      collection(db, "enquiries"),
      where("studentId", "==", studentId),
      orderBy("createdAt", "desc")
    );

    return onSnapshot(
      q,
      (snapshot) => {
        const list: EnquiryData[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EnquiryData, "id">),
        }));
        const localList = getLocalEnquiries().filter((e) => e.studentId === studentId);
        callback([...localList, ...list]);
      },
      (err) => {
        console.warn("Firestore onStudentEnquiries fallback to local storage:", err);
        const localList = getLocalEnquiries().filter((e) => e.studentId === studentId);
        callback(localList);
      }
    );
  } catch (err) {
    const localList = getLocalEnquiries().filter((e) => e.studentId === studentId);
    callback(localList);
    return () => {};
  }
}

// 4. Update enquiry status (Owner -> Replied / Closed)
export async function updateEnquiryStatus(enquiryId: string, status: "pending" | "replied" | "closed") {
  try {
    const ref = doc(db, "enquiries", enquiryId);
    await updateDoc(ref, { status });
  } catch {
    const list = getLocalEnquiries();
    const item = list.find((e) => e.id === enquiryId);
    if (item) {
      item.status = status;
      localStorage.setItem(LOCAL_ENQUIRIES_KEY, JSON.stringify(list));
    }
  }
}
