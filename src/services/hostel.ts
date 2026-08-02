import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  query,
  where,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore";
import { db } from "../config/firebase";

// ══════════════════════════════════════
// HOSTEL / PROPERTY CRUD
// ══════════════════════════════════════

export interface HostelData {
  id?: string;
  ownerId: string;
  ownerName?: string;
  ownerPhone?: string;
  ownerWhatsApp?: string;
  collegeNearby?: string;
  distanceToCollege?: string;
  type?: "hostel" | "pg" | "apartment";
  rules?: string;
  inTime?: string;
  title: string;
  description: string;
  city: string;
  address: string;
  googleMapsUrl?: string;
  latitude: number;
  longitude: number;
  rent: number;
  deposit: number;
  gender: "boys" | "girls" | "both";
  amenities: string[];
  images: string[];
  verified: boolean;
  available: boolean;
  rating: number;
  totalReviews: number;
  totalRooms: number;
  occupiedRooms: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

// Owner: Add new hostel
export async function addHostel(data: Omit<HostelData, "id" | "createdAt" | "updatedAt" | "verified" | "rating" | "totalReviews">) {
  const ref = await addDoc(collection(db, "hostels"), {
    ...data,
    verified: false,
    rating: 4.5,
    totalReviews: 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

// Owner: Update hostel
export async function updateHostel(id: string, data: Partial<HostelData>) {
  await updateDoc(doc(db, "hostels", id), {
    ...data,
    updatedAt: serverTimestamp(),
  });
}

// Owner: Delete hostel
export async function deleteHostel(id: string) {
  await deleteDoc(doc(db, "hostels", id));
}

// Owner: Get my hostels
export async function getHostelsByOwner(ownerId: string): Promise<HostelData[]> {
  try {
    const q = query(
      collection(db, "hostels"),
      where("ownerId", "==", ownerId)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as HostelData);
  } catch (err) {
    console.warn("getHostelsByOwner:", err);
    return [];
  }
}

// Public: Get all verified & live hostels for Students
export async function getVerifiedHostelsForStudents(): Promise<HostelData[]> {
  try {
    const snap = await getDocs(collection(db, "hostels"));
    const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as HostelData);
    // Filter live and verified hostels
    return all.filter((h) => h.verified && h.available);
  } catch (err) {
    console.warn("getVerifiedHostelsForStudents:", err);
    return [];
  }
}

// Admin: Get all hostels (including unverified & unavailable)
export async function getAllHostelsAdmin(): Promise<HostelData[]> {
  try {
    const snap = await getDocs(collection(db, "hostels"));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as HostelData);
  } catch (err) {
    console.warn("getAllHostelsAdmin:", err);
    return [];
  }
}

// Admin: Approve/Verify hostel (publishes it live to students!)
export async function verifyHostel(id: string, verified: boolean) {
  await updateDoc(doc(db, "hostels", id), {
    verified,
    available: verified, // Once verified by admin, make it available live
    updatedAt: serverTimestamp(),
  });
}

// Admin: Delete hostel by ID
export async function deleteHostelByAdmin(id: string): Promise<void> {
  await deleteDoc(doc(db, "hostels", id));
}

// Get single hostel by ID
export async function getHostelById(id: string): Promise<HostelData | null> {
  try {
    const snap = await getDoc(doc(db, "hostels", id));
    if (snap.exists()) {
      return { id: snap.id, ...snap.data() } as HostelData;
    }
    return null;
  } catch (err) {
    console.warn("getHostelById:", err);
    return null;
  }
}

// Get single hostel by ID
export async function getHostel(id: string): Promise<HostelData | null> {
  try {
    const snap = await getDoc(doc(db, "hostels", id));
    return snap.exists() ? ({ id: snap.id, ...snap.data() } as HostelData) : null;
  } catch (err) {
    console.warn("getHostel:", err);
    return null;
  }
}

// ══════════════════════════════════════
// ROOM CRUD
// ══════════════════════════════════════

export interface RoomData {
  id?: string;
  hostelId: string;
  type: "single" | "double" | "triple" | "quad";
  capacity: number;
  occupied: number;
  rent: number;
  deposit: number;
  amenities: string[];
  images: string[];
  available: boolean;
  createdAt?: unknown;
}

export async function addRoom(data: Omit<RoomData, "id" | "createdAt">) {
  const ref = await addDoc(collection(db, "rooms"), {
    ...data,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export async function getRoomsByHostel(hostelId: string): Promise<RoomData[]> {
  try {
    const q = query(collection(db, "rooms"), where("hostelId", "==", hostelId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as RoomData);
  } catch (err) {
    console.warn("getRoomsByHostel:", err);
    return [];
  }
}

export async function updateRoom(id: string, data: Partial<RoomData>) {
  await updateDoc(doc(db, "rooms", id), data);
}

export async function deleteRoom(id: string) {
  await deleteDoc(doc(db, "rooms", id));
}
