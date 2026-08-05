import {
  signInWithPopup,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type User,
  updateProfile,
} from "firebase/auth";
import {
  doc,
  setDoc,
  getDoc,
  getDocs,
  collection,
  query,
  where,
  serverTimestamp,
  updateDoc,
  deleteDoc,
} from "firebase/firestore";
import { auth, db } from "../config/firebase";
import type { UserRole } from "../types";

const googleProvider = new GoogleAuthProvider();

// ── Google Sign-In ──
export async function signInWithGoogle() {
  const result = await signInWithPopup(auth, googleProvider);
  await ensureUserProfile(result.user, "student");
  return result.user;
}

// ── Email Sign-Up ──
export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
  role: UserRole = "student",
  phone: string = "",
  businessName: string = ""
) {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(result.user, { displayName });
  await ensureUserProfile(result.user, role, phone, businessName);
  return result.user;
}

// ── Email Sign-In ──
export async function signInWithEmail(email: string, password: string) {
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
}

// ── Phone OTP ──
export function setupRecaptcha(elementId: string) {
  return new RecaptchaVerifier(auth, elementId, { size: "invisible" });
}

export async function sendOTP(
  phoneNumber: string,
  recaptcha: RecaptchaVerifier
) {
  return signInWithPhoneNumber(auth, phoneNumber, recaptcha);
}

// ── Sign Out ──
export async function logOut() {
  await signOut(auth);
}

// ── Auth State Listener ──
export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

// ── Ensure Firestore User Profile ──
async function ensureUserProfile(
  user: User,
  defaultRole: UserRole,
  phone: string = "",
  businessName: string = ""
) {
  try {
    const ref = doc(db, "users", user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const isOwner = defaultRole === "owner";
      await setDoc(ref, {
        uid: user.uid,
        displayName: user.displayName || "",
        email: user.email || "",
        photoURL: user.photoURL || "",
        phone,
        businessName,
        role: defaultRole,
        status: "active",
        verified: !isOwner, // Students true, Owners need Admin Approval
        verificationStatus: isOwner ? "pending_verification" : "approved",
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn("Firestore user profile sync deferred:", err);
  }
}

// ── Get Current User Role ──
export async function getUserRole(uid: string): Promise<UserRole | null> {
  try {
    const snap = await getDoc(doc(db, "users", uid));
    return snap.exists() ? (snap.data().role as UserRole) : "student";
  } catch (err) {
    console.warn("Firestore role fetch fallback:", err);
    return "student";
  }
}

// ══════════════════════════════════════
// ADMIN & OWNER: Verification & Approval
// ══════════════════════════════════════

export interface OwnerRecord {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  status: "active" | "suspended" | "pending" | "deleted";
  verified?: boolean;
  verificationStatus?: "unverified" | "pending_verification" | "approved" | "rejected";
  rejectionReason?: string;
  createdAt: unknown;
  addedBy?: string;
  businessName?: string;
  totalHostels?: number;
  // KYC fields
  govtIdType?: string;
  govtIdNumber?: string;
  licenseNumber?: string;
  bankAccount?: string;
  ifscCode?: string;
  upiId?: string;
  govtIdProofURL?: string;
  govtIdProofFileName?: string;
}

// Owner: Submit compulsory KYC verification documents
export async function submitOwnerKYC(
  uid: string,
  kyc: {
    govtIdType: string;
    govtIdNumber: string;
    licenseNumber?: string;
    bankAccount: string;
    ifscCode: string;
    upiId: string;
    govtIdProofURL?: string;
    govtIdProofFileName?: string;
  }
) {
  const updateData: Record<string, unknown> = {
    govtIdType: kyc.govtIdType,
    govtIdNumber: kyc.govtIdNumber,
    licenseNumber: kyc.licenseNumber || "",
    bankAccount: kyc.bankAccount,
    ifscCode: kyc.ifscCode,
    upiId: kyc.upiId,
    verificationStatus: "pending_verification",
    verified: false,
    updatedAt: serverTimestamp(),
  };
  if (kyc.govtIdProofURL) {
    updateData.govtIdProofURL = kyc.govtIdProofURL;
    updateData.govtIdProofFileName = kyc.govtIdProofFileName || "";
  }
  await updateDoc(doc(db, "users", uid), updateData);
}

// Admin: Get all owner applications awaiting approval
export async function getOwnerApplications(): Promise<OwnerRecord[]> {
  try {
    const all = await getAllUsers();
    return all.filter((u) => u.role === "owner");
  } catch (err) {
    console.warn("getOwnerApplications error:", err);
    return DEFAULT_OWNERS;
  }
}

// Admin: Approve or Reject Owner Application
export async function approveOwnerApplication(
  uid: string,
  approved: boolean,
  rejectionReason: string = ""
) {
  try {
    await setDoc(
      doc(db, "users", uid),
      {
        verified: approved,
        verificationStatus: approved ? "approved" : "rejected",
        rejectionReason: approved ? "" : rejectionReason,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn("approveOwnerApplication fallback:", err);
  }
}

// Admin creates owner profile in Firestore (Auto-Approved)
export async function addOwnerByAdmin(data: {
  email: string;
  displayName: string;
  phone: string;
  businessName: string;
  adminUid: string;
}) {
  const usersRef = collection(db, "users");
  const q = query(usersRef, where("email", "==", data.email));
  const existing = await getDocs(q);

  if (!existing.empty) {
    const existingDoc = existing.docs[0];
    await updateDoc(doc(db, "users", existingDoc.id), {
      role: "owner",
      businessName: data.businessName,
      phone: data.phone,
      status: "active",
      verified: true,
      verificationStatus: "approved",
      addedBy: data.adminUid,
      updatedAt: serverTimestamp(),
    });
    return existingDoc.id;
  }

  const pendingRef = doc(collection(db, "pendingOwners"));
  await setDoc(pendingRef, {
    email: data.email.toLowerCase(),
    displayName: data.displayName,
    phone: data.phone,
    businessName: data.businessName,
    role: "owner",
    status: "pending",
    addedBy: data.adminUid,
    createdAt: serverTimestamp(),
  });
  return pendingRef.id;
}

export const DEFAULT_OWNERS: OwnerRecord[] = [
  {
    uid: "o1",
    displayName: "Rajesh Deshmukh",
    email: "rajesh.deshmukh@gmail.com",
    role: "owner",
    phone: "+91 98230 49182",
    businessName: "Deshmukh Student Living",
    verified: true,
    verificationStatus: "approved",
    status: "active",
    govtIdType: "Aadhaar Card",
    govtIdNumber: "5847-9201-4829",
    bankAccount: "9182019481920",
    ifscCode: "SBIN0001234",
    upiId: "9823049182@upi",
    createdAt: "2026-08-01",
  },
  {
    uid: "o2",
    displayName: "Sunita Agarwal",
    email: "sunita.agarwal@gmail.com",
    role: "owner",
    phone: "+91 98765 43210",
    businessName: "Agarwal PG Services",
    verified: true,
    verificationStatus: "approved",
    status: "active",
    govtIdType: "PAN Card",
    govtIdNumber: "ABCDE1234F",
    bankAccount: "987654321098",
    ifscCode: "HDFC0000123",
    upiId: "sunita@okaxis",
    createdAt: "2026-08-02",
  },
  {
    uid: "o3",
    displayName: "Venkatesh Rao",
    email: "venkatesh.rao@gmail.com",
    role: "owner",
    phone: "+91 98450 12345",
    businessName: "Elite Living Spaces",
    verified: false,
    verificationStatus: "pending_verification",
    status: "active",
    govtIdType: "Aadhaar Card",
    govtIdNumber: "9482-1029-4819",
    bankAccount: "481920194812",
    ifscCode: "ICIC0000456",
    upiId: "venkatesh@icici",
    createdAt: "2026-08-03",
  },
];

const DELETED_USERS_KEY = "cs_deleted_uids";

function getDeletedUIDs(): Set<string> {
  try {
    const raw = localStorage.getItem(DELETED_USERS_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

// Get all users (admin)
export async function getAllUsers(): Promise<OwnerRecord[]> {
  try {
    const snap = await getDocs(collection(db, "users"));
    const firestoreList = snap.docs.map(
      (d) => ({ uid: d.id, ...d.data() }) as OwnerRecord
    );
    const combined = [...DEFAULT_OWNERS, ...firestoreList];
    const uniqueMap = new Map<string, OwnerRecord>();
    const deletedUIDs = getDeletedUIDs();

    combined.forEach((u) => {
      if (u.uid && !deletedUIDs.has(u.uid) && u.status !== "deleted") {
        uniqueMap.set(u.uid, u);
      }
    });
    return Array.from(uniqueMap.values());
  } catch (err) {
    console.warn("getAllUsers failed:", err);
    return DEFAULT_OWNERS;
  }
}

// Get all pending owners
export async function getPendingOwners() {
  try {
    const snap = await getDocs(collection(db, "pendingOwners"));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (err) {
    console.warn("getPendingOwners failed:", err);
    return [];
  }
}

// Update user role (admin)
export async function updateUserRole(uid: string, role: UserRole) {
  try {
    await setDoc(doc(db, "users", uid), { role, updatedAt: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.warn("updateUserRole fallback:", err);
  }
}

// Suspend/activate user (admin)
export async function updateUserStatus(
  uid: string,
  status: "active" | "suspended"
) {
  try {
    await setDoc(doc(db, "users", uid), { status, updatedAt: serverTimestamp() }, { merge: true });
  } catch (err) {
    console.warn("updateUserStatus fallback:", err);
  }
}

// Delete user/owner profile (admin)
export async function deleteUserByAdmin(uid: string) {
  try {
    const deletedSet = getDeletedUIDs();
    deletedSet.add(uid);
    localStorage.setItem(DELETED_USERS_KEY, JSON.stringify(Array.from(deletedSet)));

    await setDoc(doc(db, "users", uid), { status: "deleted", updatedAt: serverTimestamp() }, { merge: true });
    await deleteDoc(doc(db, "users", uid));
  } catch (err) {
    console.warn("deleteUserByAdmin fallback:", err);
  }
}

// Delete pending owner
export async function deletePendingOwner(id: string) {
  await deleteDoc(doc(db, "pendingOwners", id));
}

// ── Self-Delete: User deletes their own account & all data ──
export async function deleteOwnAccount(user: User) {
  const uid = user.uid;

  try {
    // 1. Delete Firestore user profile
    await deleteDoc(doc(db, "users", uid));
  } catch (err) {
    console.warn("Firestore profile delete:", err);
  }

  try {
    // 2. Delete user bookings
    const bookSnap = await getDocs(
      query(collection(db, "bookings"), where("userId", "==", uid))
    );
    for (const d of bookSnap.docs) {
      await deleteDoc(doc(db, "bookings", d.id));
    }
  } catch (err) {
    console.warn("Bookings cleanup:", err);
  }

  try {
    // 3. Delete user wallet
    await deleteDoc(doc(db, "wallets", uid));
  } catch (err) {
    console.warn("Wallet cleanup:", err);
  }

  try {
    // 4. Delete user favorites
    const favSnap = await getDocs(collection(db, "users", uid, "favorites"));
    for (const d of favSnap.docs) {
      await deleteDoc(doc(db, "users", uid, "favorites", d.id));
    }
  } catch (err) {
    console.warn("Favorites cleanup:", err);
  }

  // 5. Clear all localStorage
  localStorage.clear();

  // 6. Delete Firebase Auth account
  await user.delete();
}
