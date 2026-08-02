import {
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  deleteDoc,
  updateDoc,
  limit,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebase";
import type {
  ChatRoom,
  ChatMessage,
  Notification,
  Review,
  Favorite,
  UserProfile,
} from "../types";

// ═══════════════════════════════
//  USER PROFILES
// ═══════════════════════════════

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", uid));
  return snap.exists() ? ({ id: snap.id, ...snap.data() } as unknown as UserProfile) : null;
}

export async function updateUserProfile(uid: string, data: Partial<UserProfile>) {
  await updateDoc(doc(db, "users", uid), data as Record<string, unknown>);
}

// ═══════════════════════════════
//  CHAT
// ═══════════════════════════════

export async function createChatRoom(bookingId: string, members: string[]): Promise<string> {
  const ref = await addDoc(collection(db, "chatRooms"), {
    bookingId,
    members,
    createdAt: serverTimestamp(),
  });
  return ref.id;
}

export function subscribeToChatRooms(
  userId: string,
  callback: (rooms: ChatRoom[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "chatRooms"),
    where("members", "array-contains", userId),
    orderBy("lastMessageAt", "desc")
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as ChatRoom));
  });
}

export async function sendMessage(chatRoomId: string, senderId: string, text: string, imageUrl?: string) {
  const msgRef = collection(db, "chatRooms", chatRoomId, "messages");
  await addDoc(msgRef, {
    senderId,
    text,
    imageUrl: imageUrl || null,
    read: false,
    createdAt: serverTimestamp(),
  });
  // Update last message on chat room
  await updateDoc(doc(db, "chatRooms", chatRoomId), {
    lastMessage: text,
    lastMessageAt: serverTimestamp(),
  });
}

export function subscribeToMessages(
  chatRoomId: string,
  callback: (msgs: ChatMessage[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "chatRooms", chatRoomId, "messages"),
    orderBy("createdAt", "asc")
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as ChatMessage));
  });
}

// ═══════════════════════════════
//  NOTIFICATIONS
// ═══════════════════════════════

export function subscribeToNotifications(
  userId: string,
  callback: (notifs: Notification[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "notifications"),
    where("userId", "==", userId),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as Notification));
  });
}

export async function markNotificationRead(notifId: string) {
  await updateDoc(doc(db, "notifications", notifId), { read: true });
}

// ═══════════════════════════════
//  FAVORITES
// ═══════════════════════════════

export async function addFavorite(userId: string, propertyId: string) {
  await addDoc(collection(db, "favorites"), {
    userId,
    propertyId,
    createdAt: serverTimestamp(),
  });
}

export async function removeFavorite(favId: string) {
  await deleteDoc(doc(db, "favorites", favId));
}

export function subscribeToFavorites(
  userId: string,
  callback: (favs: Favorite[]) => void
): Unsubscribe {
  const q = query(collection(db, "favorites"), where("userId", "==", userId));
  return onSnapshot(q, (snap) => {
    callback(snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as Favorite));
  });
}

// ═══════════════════════════════
//  REVIEWS
// ═══════════════════════════════

export async function addReview(propertyId: string, studentId: string, rating: number, comment: string) {
  await addDoc(collection(db, "reviews"), {
    propertyId,
    studentId,
    rating,
    comment,
    createdAt: serverTimestamp(),
  });
}

export async function getPropertyReviews(propertyId: string): Promise<Review[]> {
  const q = query(
    collection(db, "reviews"),
    where("propertyId", "==", propertyId),
    orderBy("createdAt", "desc"),
    limit(50)
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as unknown as Review);
}

// ═══════════════════════════════
//  PRESENCE
// ═══════════════════════════════

export async function setPresence(uid: string, online: boolean) {
  await setDoc(doc(db, "presence", uid), {
    online,
    lastSeen: serverTimestamp(),
  });
}

export function subscribeToPresence(uid: string, callback: (online: boolean) => void): Unsubscribe {
  return onSnapshot(doc(db, "presence", uid), (snap) => {
    callback(snap.exists() ? snap.data().online === true : false);
  });
}
