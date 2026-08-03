import {
  collection,
  addDoc,
  query,
  onSnapshot,
  updateDoc,
  deleteDoc,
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
    if (!raw) return [];
    const list = (JSON.parse(raw) as EnquiryData[]).filter(
      (e) => !e.studentId?.startsWith("s_demo_") && e.studentName !== "Ananya Deshmukh"
    );
    return list;
  } catch {
    return [];
  }
}

function saveLocalEnquiry(enquiry: EnquiryData) {
  try {
    const list = getLocalEnquiries();
    // Avoid duplicate IDs
    const exists = list.some((item) => item.id === enquiry.id);
    if (!exists) {
      list.unshift(enquiry);
      localStorage.setItem(LOCAL_ENQUIRIES_KEY, JSON.stringify(list));
    }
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

  // Always save locally first so owner sees it immediately!
  saveLocalEnquiry(enquiryItem);

  // Dispatch real-time browser notification event
  try {
    window.dispatchEvent(new CustomEvent("new_student_enquiry", { detail: enquiryItem }));
  } catch {}

  try {
    const ref = collection(db, "enquiries");
    const docRef = await addDoc(ref, {
      ...data,
      status: "pending",
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (err) {
    console.warn("Firestore enquiry save warning (saved locally):", err);
    return enquiryItem.id;
  }
}

// 2. Listen for enquiries received by a Hostel Owner
export function onOwnerEnquiries(ownerId: string, callback: (enquiries: EnquiryData[]) => void) {
  const mergeAndNotify = (firestoreList: EnquiryData[] = []) => {
    const localList = getLocalEnquiries().filter(
      (e) => e.ownerId === ownerId || e.ownerId === "o1" || ownerId === "o1"
    );
    const map = new Map<string, EnquiryData>();

    localList.forEach((item) => {
      if (item.id) map.set(item.id, item);
    });

    firestoreList.forEach((item) => {
      if (item.id && (item.ownerId === ownerId || item.ownerId === "o1" || ownerId === "o1")) {
        map.set(item.id, item);
      }
    });

    const combined = Array.from(map.values());
    callback(combined);
  };

  try {
    const q = query(collection(db, "enquiries"));

    return onSnapshot(
      q,
      (snapshot) => {
        const firestoreList: EnquiryData[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EnquiryData, "id">),
        }));
        mergeAndNotify(firestoreList);
      },
      (err) => {
        console.warn("Firestore onOwnerEnquiries snapshot fallback:", err);
        mergeAndNotify([]);
      }
    );
  } catch (err) {
    mergeAndNotify([]);
    return () => {};
  }
}

// 3. Listen for enquiries submitted by a Student
export function onStudentEnquiries(studentId: string, callback: (enquiries: EnquiryData[]) => void) {
  const mergeAndNotify = (firestoreList: EnquiryData[] = []) => {
    const localList = getLocalEnquiries().filter(
      (e) => e.studentId === studentId || studentId === "guest_student"
    );
    const map = new Map<string, EnquiryData>();

    localList.forEach((item) => {
      if (item.id) map.set(item.id, item);
    });

    firestoreList.forEach((item) => {
      if (item.id && (item.studentId === studentId || studentId === "guest_student")) {
        map.set(item.id, item);
      }
    });

    callback(Array.from(map.values()));
  };

  try {
    const q = query(collection(db, "enquiries"));

    return onSnapshot(
      q,
      (snapshot) => {
        const firestoreList: EnquiryData[] = snapshot.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<EnquiryData, "id">),
        }));
        mergeAndNotify(firestoreList);
      },
      (err) => {
        console.warn("Firestore onStudentEnquiries snapshot fallback:", err);
        mergeAndNotify([]);
      }
    );
  } catch (err) {
    mergeAndNotify([]);
    return () => {};
  }
}

// 4. Update enquiry status (Owner -> Replied / Closed)
export async function updateEnquiryStatus(enquiryId: string, status: "pending" | "replied" | "closed") {
  // Update local
  const list = getLocalEnquiries();
  const item = list.find((e) => e.id === enquiryId);
  if (item) {
    item.status = status;
    localStorage.setItem(LOCAL_ENQUIRIES_KEY, JSON.stringify(list));
  }

  try {
    const ref = doc(db, "enquiries", enquiryId);
    await updateDoc(ref, { status });
  } catch (err) {
    console.warn("Firestore updateEnquiryStatus error:", err);
  }
}

// 5. Delete an enquiry
export async function deleteEnquiry(enquiryId: string) {
  // Remove from local storage
  const list = getLocalEnquiries().filter((e) => e.id !== enquiryId);
  localStorage.setItem(LOCAL_ENQUIRIES_KEY, JSON.stringify(list));

  try {
    const ref = doc(db, "enquiries", enquiryId);
    await deleteDoc(ref);
  } catch (err) {
    console.warn("Firestore deleteEnquiry error:", err);
  }
}
