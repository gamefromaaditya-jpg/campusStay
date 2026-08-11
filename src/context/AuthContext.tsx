import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { type User } from "firebase/auth";
import {
  doc,
  getDoc,
  setDoc,
  getDocs,
  collection,
  query,
  where,
  deleteDoc,
  serverTimestamp,
  updateDoc,
  onSnapshot,
} from "firebase/firestore";
import { onAuthChange } from "../services/auth";
import { db } from "../config/firebase";
import type { UserRole } from "../types";

interface AuthState {
  user: User | null;
  role: UserRole | null;
  loading: boolean;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthState>({
  user: null,
  role: null,
  loading: true,
  isAdmin: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    role: null,
    loading: true,
    isAdmin: false,
  });

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;

    const unsub = onAuthChange(async (user) => {
      // Clean up previous profile listener
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      if (!user) {
        setState({ user: null, role: null, loading: false, isAdmin: false });
        return;
      }

      // Check admin status via Firebase Custom Claims (server-verifiable)
      let hasAdminClaim = false;
      try {
        const tokenResult = await user.getIdTokenResult(true); // force refresh
        hasAdminClaim = tokenResult.claims.admin === true;
      } catch (err) {
        console.warn("Failed to check admin claims:", err);
      }

      if (hasAdminClaim) {
        // Admin status is from custom claims, not Firestore role field.
        // Ensure profile exists with a valid role ("student" for rules compliance).
        await ensureProfile(user, "student");
        setState({ user, role: "admin", loading: false, isAdmin: true });
        return;
      }

      // Check pending owner invite from admin
      try {
        const pending = await checkPendingOwner(user.email || "");
        if (pending) {
          await ensureProfile(user, "owner", pending.businessName as string);
          setState({ user, role: "owner", loading: false, isAdmin: false });
          return;
        }
      } catch (err) {
        console.warn("Pending owner check failed:", err);
      }

      // Listen to Firestore user doc in realtime
      unsubProfile = onSnapshot(
        doc(db, "users", user.uid),
        (snap) => {
          if (snap.exists()) {
            const role = (snap.data().role as UserRole) || "student";
            setState({ user, role, loading: false, isAdmin: false });
          } else {
            // Doc not created yet — show loading briefly, signUpWithEmail will create it
            setState((prev) =>
              prev.loading ? prev : { user, role: "student", loading: false, isAdmin: false }
            );
          }
        },
        (err) => {
          console.warn("Profile listener error:", err);
          setState({ user, role: "student", loading: false, isAdmin: false });
        }
      );

      // Fallback: if doc doesn't exist after 2s, default to student
      setTimeout(() => {
        setState((prev) =>
          prev.loading ? { user, role: "student", loading: false, isAdmin: false } : prev
        );
      }, 2000);
    });

    return () => {
      unsub();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

// Create user profile in Firestore if it doesn't exist.
// Does NOT update role on existing profiles (blocked by security rules).
async function ensureProfile(user: User, role: UserRole, businessName?: string) {
  try {
    const ref = doc(db, "users", user.uid);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        uid: user.uid,
        displayName: user.displayName || "",
        email: user.email || "",
        photoURL: user.photoURL || "",
        phone: "",
        role,
        status: "active",
        businessName: businessName || "",
        createdAt: serverTimestamp(),
      });
    }
    // Note: role updates on existing docs are admin-only (security rules enforce this)
  } catch (err) {
    console.warn("ensureProfile failed:", err);
  }
}

// Check if admin pre-registered this email as pending owner
async function checkPendingOwner(email: string): Promise<Record<string, unknown> | null> {
  if (!email) return null;
  try {
    const q = query(
      collection(db, "pendingOwners"),
      where("email", "==", email.toLowerCase())
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const data = snap.docs[0].data();
      await deleteDoc(doc(db, "pendingOwners", snap.docs[0].id));
      return data;
    }
  } catch (err) {
    console.warn("checkPendingOwner failed:", err);
  }
  return null;
}
