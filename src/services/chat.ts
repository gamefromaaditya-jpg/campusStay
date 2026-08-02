import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebase";

// ══════════════════════════════════════
// REAL-TIME FIRESTORE CHAT SERVICE
// ══════════════════════════════════════

export interface ChatRoom {
  id: string;
  participants: string[]; // [studentUid, ownerUid]
  participantNames: Record<string, string>;
  hostelId?: string;
  hostelTitle?: string;
  lastMessage: string;
  lastMessageAt: unknown;
  createdAt: unknown;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: unknown;
}

// Generate deterministic chat ID from two UIDs
function makeChatId(uid1: string, uid2: string): string {
  return [uid1, uid2].sort().join("_");
}

// Get or create a chat room between two users
export async function getOrCreateChat(
  studentUid: string,
  ownerUid: string,
  studentName: string,
  ownerName: string,
  hostelId?: string,
  hostelTitle?: string
): Promise<string> {
  const chatId = makeChatId(studentUid, ownerUid);
  const chatRef = doc(db, "chats", chatId);
  const snap = await getDoc(chatRef);

  if (!snap.exists()) {
    await setDoc(chatRef, {
      participants: [studentUid, ownerUid],
      participantNames: {
        [studentUid]: studentName,
        [ownerUid]: ownerName,
      },
      hostelId: hostelId || "",
      hostelTitle: hostelTitle || "",
      lastMessage: "",
      lastMessageAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    });
  }

  return chatId;
}

// Get or create a support chat between a student and Admin
export async function getOrCreateSupportChat(
  studentUid: string,
  studentName: string
): Promise<string> {
  // Find Admin user UID
  let adminUid = "";
  let adminName = "CampusStay Admin Support";

  try {
    const q = query(collection(db, "users"), where("role", "==", "admin"));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const adminDoc = snap.docs[0];
      adminUid = adminDoc.id;
      adminName = adminDoc.data().displayName || "CampusStay Support Admin";
    }
  } catch {}

  // Fallback if admin doc search is empty
  if (!adminUid) {
    adminUid = "admin_platform_support";
  }

  return getOrCreateChat(
    studentUid,
    adminUid,
    studentName || "Student",
    adminName,
    "support",
    "🎧 24/7 CampusStay Student Support"
  );
}

// Send a message in a chat room
export async function sendMessage(
  chatId: string,
  senderId: string,
  senderName: string,
  text: string
) {
  // Add message to subcollection
  await addDoc(collection(db, "chats", chatId, "messages"), {
    senderId,
    senderName,
    text,
    createdAt: serverTimestamp(),
  });

  // Update last message on chat room
  await updateDoc(doc(db, "chats", chatId), {
    lastMessage: text,
    lastMessageAt: serverTimestamp(),
  });
}

// Get all chat rooms for a user (realtime)
export function onChatRooms(
  uid: string,
  callback: (rooms: ChatRoom[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "chats"),
    where("participants", "array-contains", uid)
  );

  return onSnapshot(q, (snap) => {
    const rooms = snap.docs
      .map((d) => ({ id: d.id, ...d.data() }) as ChatRoom)
      .sort((a, b) => {
        const aTime = (a.lastMessageAt as any)?.seconds || 0;
        const bTime = (b.lastMessageAt as any)?.seconds || 0;
        return bTime - aTime;
      });
    callback(rooms);
  });
}

// Listen to messages in a chat room (realtime)
export function onMessages(
  chatId: string,
  callback: (messages: ChatMessage[]) => void
): Unsubscribe {
  const q = query(
    collection(db, "chats", chatId, "messages"),
    orderBy("createdAt", "asc")
  );

  return onSnapshot(q, (snap) => {
    const msgs = snap.docs.map(
      (d) => ({ id: d.id, ...d.data() }) as ChatMessage
    );
    callback(msgs);
  });
}

// Get chat rooms (one-time fetch)
export async function getChatRooms(uid: string): Promise<ChatRoom[]> {
  try {
    const q = query(
      collection(db, "chats"),
      where("participants", "array-contains", uid)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ChatRoom);
  } catch {
    return [];
  }
}
