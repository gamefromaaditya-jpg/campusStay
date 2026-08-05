import {
  collection,
  doc,
  addDoc,
  getDocs,
  deleteDoc,
  query,
  onSnapshot,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebase";

export interface College {
  id?: string;
  name: string;
  city: string;
  address: string;
  googleMapsUrl?: string;
  createdAt?: unknown;
}

const COLLEGES_COLLECTION = "colleges";
const LOCAL_COLLEGES_KEY = "campusstay_local_colleges";

const DEFAULT_COLLEGES: College[] = [
  { id: "col-1", name: "St. Xavier's College", city: "Mumbai", address: "Fort, Mumbai, Maharashtra 400001", googleMapsUrl: "https://maps.google.com/maps?q=St.+Xavier's+College+Mumbai&output=embed" },
  { id: "col-2", name: "Symbiosis International University", city: "Pune", address: "Viman Nagar, Pune, Maharashtra 411014", googleMapsUrl: "https://maps.google.com/maps?q=Symbiosis+Viman+Nagar+Pune&output=embed" },
  { id: "col-3", name: "Christ University", city: "Bangalore", address: "Koramangala, Bangalore, Karnataka 560029", googleMapsUrl: "https://maps.google.com/maps?q=Christ+University+Bangalore&output=embed" },
  { id: "col-4", name: "DU North Campus", city: "Delhi", address: "University Enclave, New Delhi, Delhi 110007", googleMapsUrl: "https://maps.google.com/maps?q=DU+North+Campus+Delhi&output=embed" },
  { id: "col-5", name: "IIT Bombay", city: "Mumbai", address: "Powai, Mumbai, Maharashtra 400076", googleMapsUrl: "https://maps.google.com/maps?q=IIT+Bombay+Powai&output=embed" },
  { id: "col-6", name: "Sardar Patel Institute of Technology (SPIT)", city: "Mumbai", address: "Andheri West, Mumbai, Maharashtra 400058", googleMapsUrl: "https://maps.google.com/maps?q=SPIT+Andheri+Mumbai&output=embed" },
];

function getLocalColleges(): College[] {
  try {
    const raw = localStorage.getItem(LOCAL_COLLEGES_KEY);
    if (!raw) return DEFAULT_COLLEGES;
    return JSON.parse(raw);
  } catch {
    return DEFAULT_COLLEGES;
  }
}

function saveLocalColleges(list: College[]) {
  try {
    localStorage.setItem(LOCAL_COLLEGES_KEY, JSON.stringify(list));
  } catch {}
}

const DELETED_COLLEGES_KEY = "campusstay_deleted_colleges";

function getDeletedCollegeIds(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_COLLEGES_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

export async function addCollegeByAdmin(data: Omit<College, "id" | "createdAt">): Promise<string> {
  const newCol: College = {
    id: "col_" + Date.now(),
    ...data,
  };
  const list = getLocalColleges();
  list.unshift(newCol);
  saveLocalColleges(list);

  try {
    const ref = await addDoc(collection(db, COLLEGES_COLLECTION), {
      ...data,
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch {
    return newCol.id!;
  }
}

export async function getAllColleges(): Promise<College[]> {
  const deletedIds = getDeletedCollegeIds();
  try {
    const snap = await getDocs(collection(db, COLLEGES_COLLECTION));
    const customColleges = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as College);
    const combined = [...customColleges, ...getLocalColleges()];
    const uniqueMap = new Map<string, College>();
    combined.forEach((c) => {
      const colId = c.id || c.name.toLowerCase();
      if (!deletedIds.has(c.id || "") && !deletedIds.has(c.name.toLowerCase())) {
        uniqueMap.set(c.name.toLowerCase(), c);
      }
    });
    return Array.from(uniqueMap.values());
  } catch {
    const local = getLocalColleges().filter(c => !deletedIds.has(c.id || "") && !deletedIds.has(c.name.toLowerCase()));
    return local;
  }
}

export function onCollegesList(callback: (colleges: College[]) => void): Unsubscribe {
  const notify = (firestoreList: College[] = []) => {
    const local = getLocalColleges();
    const combined = [...firestoreList, ...local];
    const map = new Map<string, College>();
    const deletedIds = getDeletedCollegeIds();
    combined.forEach((c) => {
      if (c.name && !deletedIds.has(c.id || "") && !deletedIds.has(c.name.toLowerCase())) {
        map.set(c.name.toLowerCase(), c);
      }
    });
    callback(Array.from(map.values()));
  };

  try {
    const q = query(collection(db, COLLEGES_COLLECTION));
    return onSnapshot(
      q,
      (snap) => {
        const firestoreList = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as College);
        notify(firestoreList);
      },
      () => notify([])
    );
  } catch {
    notify([]);
    return () => {};
  }
}

export async function deleteCollegeByAdmin(id: string): Promise<void> {
  const deletedIds = getDeletedCollegeIds();
  deletedIds.add(id);
  localStorage.setItem(DELETED_COLLEGES_KEY, JSON.stringify(Array.from(deletedIds)));

  const list = getLocalColleges().filter((c) => c.id !== id && c.name.toLowerCase() !== id.toLowerCase());
  saveLocalColleges(list);

  try {
    await deleteDoc(doc(db, COLLEGES_COLLECTION, id));
  } catch {}
}
