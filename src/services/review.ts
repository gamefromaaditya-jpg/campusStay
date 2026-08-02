import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebase";

export interface HostelReview {
  id?: string;
  hostelId: string;
  studentId: string;
  studentName: string;
  studentPhoto?: string;
  rating: number; // 1 to 5
  comment: string;
  createdAt?: unknown;
}

const REVIEWS_COLLECTION = "reviews";

// Add a new review and update hostel's overall rating and totalReviews count
export async function addReview(
  hostelId: string,
  studentId: string,
  studentName: string,
  studentPhoto: string,
  rating: number,
  comment: string
): Promise<string> {
  // 1. Add review doc
  const docRef = await addDoc(collection(db, REVIEWS_COLLECTION), {
    hostelId,
    studentId,
    studentName,
    studentPhoto: studentPhoto || "",
    rating,
    comment,
    createdAt: serverTimestamp(),
  });

  // 2. Recalculate average rating & total reviews for this hostel
  try {
    const q = query(collection(db, REVIEWS_COLLECTION), where("hostelId", "==", hostelId));
    const snap = await getDocs(q);
    const reviews = snap.docs.map((d) => d.data() as HostelReview);
    const totalCount = reviews.length;
    const avgRating = totalCount > 0 ? Number((reviews.reduce((acc, curr) => acc + curr.rating, 0) / totalCount).toFixed(1)) : rating;

    // 3. Update hostel doc in Firestore
    await updateDoc(doc(db, "hostels", hostelId), {
      rating: avgRating,
      totalReviews: totalCount,
    });
  } catch (err) {
    console.warn("Error updating hostel rating stats:", err);
  }

  return docRef.id;
}

// Get reviews for hostel once
export async function getReviewsForHostel(hostelId: string): Promise<HostelReview[]> {
  try {
    const q = query(
      collection(db, REVIEWS_COLLECTION),
      where("hostelId", "==", hostelId),
      orderBy("createdAt", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as HostelReview);
  } catch (err) {
    // Fallback query if index is building
    try {
      const qFallback = query(collection(db, REVIEWS_COLLECTION), where("hostelId", "==", hostelId));
      const snap = await getDocs(qFallback);
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as HostelReview);
    } catch {
      return [];
    }
  }
}

// Real-time listener for hostel reviews
export function onReviewsForHostel(hostelId: string, callback: (reviews: HostelReview[]) => void): Unsubscribe {
  const q = query(collection(db, REVIEWS_COLLECTION), where("hostelId", "==", hostelId));
  return onSnapshot(q, (snap) => {
    const reviews = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as HostelReview);
    // Sort in memory by createdAt desc
    reviews.sort((a, b) => {
      const tA = (a.createdAt as { seconds?: number })?.seconds || 0;
      const tB = (b.createdAt as { seconds?: number })?.seconds || 0;
      return tB - tA;
    });
    callback(reviews);
  });
}

// Update existing review
export async function updateReview(
  reviewId: string,
  hostelId: string,
  rating: number,
  comment: string
): Promise<void> {
  await updateDoc(doc(db, REVIEWS_COLLECTION, reviewId), {
    rating,
    comment,
    updatedAt: serverTimestamp(),
  });

  // Recalculate rating
  try {
    const q = query(collection(db, REVIEWS_COLLECTION), where("hostelId", "==", hostelId));
    const snap = await getDocs(q);
    const reviews = snap.docs.map((d) => d.data() as HostelReview);
    const totalCount = reviews.length;
    const avgRating = totalCount > 0 ? Number((reviews.reduce((acc, curr) => acc + curr.rating, 0) / totalCount).toFixed(1)) : 4.5;

    await updateDoc(doc(db, "hostels", hostelId), {
      rating: avgRating,
      totalReviews: totalCount,
    });
  } catch (err) {
    console.warn("Error updating stats:", err);
  }
}

// Delete review
export async function deleteReview(reviewId: string, hostelId: string): Promise<void> {
  await deleteDoc(doc(db, REVIEWS_COLLECTION, reviewId));

  // Recalculate rating
  try {
    const q = query(collection(db, REVIEWS_COLLECTION), where("hostelId", "==", hostelId));
    const snap = await getDocs(q);
    const reviews = snap.docs.map((d) => d.data() as HostelReview);
    const totalCount = reviews.length;
    const avgRating = totalCount > 0 ? Number((reviews.reduce((acc, curr) => acc + curr.rating, 0) / totalCount).toFixed(1)) : 4.5;

    await updateDoc(doc(db, "hostels", hostelId), {
      rating: avgRating,
      totalReviews: totalCount,
    });
  } catch (err) {
    console.warn("Error updating stats:", err);
  }
}
