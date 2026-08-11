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
// SECURITY: Role is always forced to "student" for self-registration.
// Owner/Admin roles can only be assigned by admin via custom claims or pendingOwners.
export async function signUpWithEmail(
  email: string,
  password: string,
  displayName: string,
  _role: UserRole = "student", // Ignored for security — always "student"
  phone: string = "",
  businessName: string = ""
) {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(result.user, { displayName });
  // Force student role regardless of what was passed
  await ensureUserProfile(result.user, "student", phone, businessName);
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
        verified: !isOwner,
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
  // KYC fields — never expose raw values to frontend listing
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
    return [];
  }
}

// Admin: Approve or Reject Owner Application
export async function approveOwnerApplication(
  uid: string,
  approved: boolean,
  rejectionReason: string = ""
) {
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

// Get all users (admin)
export async function getAllUsers(): Promise<OwnerRecord[]> {
  try {
    const snap = await getDocs(collection(db, "users"));
    return snap.docs
      .map((d) => ({ uid: d.id, ...d.data() }) as OwnerRecord)
      .filter((u) => u.status !== "deleted");
  } catch (err) {
    console.warn("getAllUsers failed:", err);
    return [];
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

// Update user role (admin only — requires admin custom claim on Firestore rules)
export async function updateUserRole(uid: string, role: UserRole) {
  await setDoc(
    doc(db, "users", uid),
    { role, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

// Suspend/activate user (admin)
export async function updateUserStatus(
  uid: string,
  status: "active" | "suspended"
) {
  await setDoc(
    doc(db, "users", uid),
    { status, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

// Delete user/owner profile (admin)
export async function deleteUserByAdmin(uid: string) {
  try {
    await setDoc(
      doc(db, "users", uid),
      { status: "deleted", updatedAt: serverTimestamp() },
      { merge: true }
    );
    await deleteDoc(doc(db, "users", uid));
  } catch (err) {
    console.warn("deleteUserByAdmin error:", err);
    throw err;
  }
}

// Delete pending owner
export async function deletePendingOwner(id: string) {
  await deleteDoc(doc(db, "pendingOwners", id));
}

// ── Self-Delete: User deletes their own account & associated user data ──
// TODO: Production Backend: Deploy Firebase Cloud Function auth.user().onDelete() for automatic cascading data cleanup.
export async function deleteOwnAccount(user: User) {
  const uid = user.uid;

  // 1. Delete user document, favorites, and bookings
  const errors: string[] = [];

  try {
    const favSnap = await getDocs(
      query(collection(db, "favorites"), where("userId", "==", uid))
    );
    for (const d of favSnap.docs) {
      await deleteDoc(doc(db, "favorites", d.id));
    }
  } catch (err) {
    errors.push("Failed to delete favorites data.");
  }

  try {
    const bookSnap = await getDocs(
      query(collection(db, "bookings"), where("studentId", "==", uid))
    );
    for (const d of bookSnap.docs) {
      await deleteDoc(doc(db, "bookings", d.id));
    }
  } catch (err) {
    errors.push("Failed to delete bookings data.");
  }

  try {
    await deleteDoc(doc(db, "users", uid));
  } catch (err) {
    errors.push("Failed to delete user profile document.");
  }

  // 2. Delete Firebase Auth account (MUST succeed)
  try {
    await user.delete();
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    if (message.includes("requires-recent-login")) {
      throw new Error("Security Requirement: Please log out and sign in again before deleting your account.");
    }
    throw new Error(`Failed to delete authentication account: ${message}`);
  }

  if (errors.length > 0) {
    console.warn("Some non-critical cleanup steps failed during account deletion:", errors);
  }
}
