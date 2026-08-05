import {
  collection,
  doc,
  addDoc,
  setDoc,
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
  foodIncluded?: boolean;
  electricityIncluded?: boolean;
  minStay?: string;
  noticePeriod?: string;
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
  try {
    await updateDoc(doc(db, "hostels", id), {
      ...data,
      updatedAt: serverTimestamp(),
    });
  } catch {
    await setDoc(
      doc(db, "hostels", id),
      {
        ...data,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  }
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

import { getCachedVerifiedHostels, invalidateHostelCache } from "./hostelCache";
export { getCachedVerifiedHostels, invalidateHostelCache };

// Public: Get all verified & live hostels for Students (Uses Zero-Read Cache)
export async function getVerifiedHostelsForStudents(forceRefresh = false): Promise<HostelData[]> {
  return getCachedVerifiedHostels(forceRefresh);
}

export const DEFAULT_HOSTELS: HostelData[] = [
  {
    id: "p1",
    ownerId: "o1",
    ownerName: "Rajesh Deshmukh",
    ownerPhone: "+91 98230 49182",
    title: "St. Xavier's Student Residence",
    description: "Premium student hostel opposite St. Xavier College campus.",
    city: "Mumbai",
    address: "Fort, Mumbai - 400001",
    latitude: 18.9438,
    longitude: 72.8315,
    rent: 8500,
    deposit: 15000,
    available: true,
    verified: true,
    rating: 4.8,
    totalReviews: 24,
    gender: "boys",
    amenities: ["WiFi", "Food Included", "AC", "Laundry", "CCTV", "Biometric Entry"],
    images: ["https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=800&q=80"],
    totalRooms: 12,
    occupiedRooms: 9,
  },
  {
    id: "p2",
    ownerId: "o2",
    ownerName: "Sunita Agarwal",
    ownerPhone: "+91 98765 43210",
    title: "Royal Girls Luxury PG",
    description: "Safe & luxury PG for women near Symbiosis Pune.",
    city: "Pune",
    address: "Viman Nagar, Pune - 411014",
    latitude: 18.5679,
    longitude: 73.9143,
    rent: 7200,
    deposit: 12000,
    available: true,
    verified: true,
    rating: 4.9,
    totalReviews: 38,
    gender: "girls",
    amenities: ["WiFi", "Food Included", "Security Guard", "CCTV", "Power Backup"],
    images: ["https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=800&q=80"],
    totalRooms: 10,
    occupiedRooms: 8,
  },
  {
    id: "p3",
    ownerId: "o3",
    ownerName: "Venkatesh Rao",
    ownerPhone: "+91 98450 12345",
    title: "Campus Elite Boys Hostel",
    description: "Modern boys hostel with gaming room & gym.",
    city: "Bangalore",
    address: "Koramangala, Bangalore - 560029",
    latitude: 12.9352,
    longitude: 77.6245,
    rent: 9000,
    deposit: 18000,
    available: true,
    verified: true,
    rating: 4.7,
    totalReviews: 19,
    gender: "boys",
    amenities: ["WiFi", "Food Included", "Gaming Room", "CCTV", "Study Room"],
    images: ["https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=800&q=80"],
    totalRooms: 15,
    occupiedRooms: 12,
  },
];

// Admin: Get all hostels (including unverified & unavailable)
export async function getAllHostelsAdmin(): Promise<HostelData[]> {
  try {
    const snap = await getDocs(collection(db, "hostels"));
    const firestoreList = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as HostelData);
    const combined = [...firestoreList, ...DEFAULT_HOSTELS];
    const uniqueMap = new Map<string, HostelData>();
    combined.forEach((h) => {
      if (h.id) uniqueMap.set(h.id, h);
    });
    return Array.from(uniqueMap.values());
  } catch (err) {
    console.warn("getAllHostelsAdmin fallback:", err);
    return DEFAULT_HOSTELS;
  }
}

// Admin: Approve/Verify hostel (publishes it live to students!)
export async function verifyHostel(id: string, verified: boolean) {
  const defaultItem = DEFAULT_HOSTELS.find((h) => h.id === id);
  try {
    const docRef = doc(db, "hostels", id);
    const snap = await getDoc(docRef);
    if (!snap.exists() && defaultItem) {
      await setDoc(docRef, {
        ...defaultItem,
        verified,
        available: verified,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(docRef, {
        verified,
        available: verified, // Once verified by admin, make it available live
        updatedAt: serverTimestamp(),
      });
    }
  } catch {
    // Fallback setDoc with merge for unseeded document
    const payload = defaultItem
      ? { ...defaultItem, verified, available: verified, updatedAt: serverTimestamp() }
      : { verified, available: verified, updatedAt: serverTimestamp() };
    await setDoc(doc(db, "hostels", id), payload, { merge: true });
  }
}

// Admin: Delete hostel by ID
export async function deleteHostelByAdmin(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, "hostels", id));
  } catch {}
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
