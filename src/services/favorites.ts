import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  getDocs,
  query,
  where,
  onSnapshot,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebase";

export interface FavoriteItem {
  id?: string;
  userId: string;
  hostelId: string;
  hostelTitle?: string;
  hostelCity?: string;
  hostelRent?: number;
  hostelImage?: string;
  createdAt?: unknown;
}

const FAVORITES_COLLECTION = "favorites";

// Toggle favorite: Add if not present, remove if present
export async function toggleFavorite(
  userId: string,
  hostelData: { id: string; title: string; city: string; rent: number; image?: string }
): Promise<boolean> {
  const q = query(
    collection(db, FAVORITES_COLLECTION),
    where("userId", "==", userId),
    where("hostelId", "==", hostelData.id)
  );
  const snap = await getDocs(q);

  if (!snap.empty) {
    // Delete existing favorite
    for (const d of snap.docs) {
      await deleteDoc(doc(db, FAVORITES_COLLECTION, d.id));
    }
    return false; // Now unfavorited
  } else {
    // Add new favorite
    await addDoc(collection(db, FAVORITES_COLLECTION), {
      userId,
      hostelId: hostelData.id,
      hostelTitle: hostelData.title,
      hostelCity: hostelData.city,
      hostelRent: hostelData.rent,
      hostelImage: hostelData.image || "",
      createdAt: serverTimestamp(),
    });
    return true; // Now favorited
  }
}

// Check if hostel is favorited by user
export async function checkIsFavorite(userId: string, hostelId: string): Promise<boolean> {
  try {
    const q = query(
      collection(db, FAVORITES_COLLECTION),
      where("userId", "==", userId),
      where("hostelId", "==", hostelId)
    );
    const snap = await getDocs(q);
    return !snap.empty;
  } catch {
    return false;
  }
}

// Get all favorited hostel IDs for user (Realtime)
export function onUserFavorites(userId: string, callback: (items: FavoriteItem[]) => void): Unsubscribe {
  const q = query(collection(db, FAVORITES_COLLECTION), where("userId", "==", userId));
  return onSnapshot(q, (snap) => {
    const favs = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as FavoriteItem);
    callback(favs);
  });
}
