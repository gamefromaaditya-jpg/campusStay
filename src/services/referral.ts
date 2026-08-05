import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  getDocs,
  addDoc,
  serverTimestamp,
  increment,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { WALLETS_COLLECTION, TRANSACTIONS_COLLECTION, getOrCreateWallet } from "./wallet";

export interface ReferralData {
  referralCode: string;
  totalReferred: number;
  totalCoinsEarned: number;
  hasUsedReferralCode: boolean;
  referredByCode?: string;
}

// Generate deterministic 6-character uppercase referral code
export function generateCode(userId: string): string {
  const cleanId = userId.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  return `CS-${cleanId.slice(0, 6).padEnd(6, "X")}`;
}

// Get or create unique referral code for user
export async function getOrCreateReferralCode(userId: string): Promise<string> {
  const userRef = doc(db, "users", userId);
  const snap = await getDoc(userRef);

  if (snap.exists() && snap.data()?.referralCode) {
    return snap.data().referralCode;
  }

  const newCode = generateCode(userId);
  await setDoc(userRef, { referralCode: newCode }, { merge: true });
  return newCode;
}

// Get referral statistics for user
export async function getReferralStats(userId: string): Promise<ReferralData> {
  const code = await getOrCreateReferralCode(userId);
  const userRef = doc(db, "users", userId);
  let hasUsedReferralCode = false;
  let referredByCode: string | undefined = undefined;

  try {
    const userSnap = await getDoc(userRef);
    if (userSnap.exists() && userSnap.data()?.referredBy) {
      hasUsedReferralCode = true;
      referredByCode = userSnap.data()?.referredByCode || "CLAIMED";
    }
  } catch {}

  // Check local cache
  try {
    const localUsed = localStorage.getItem(`referredByCode_${userId}`);
    if (localUsed) {
      hasUsedReferralCode = true;
      referredByCode = localUsed;
    }
  } catch {}

  try {
    const q = query(collection(db, "users"), where("referredBy", "==", userId));
    const snap = await getDocs(q);
    const totalReferred = snap.size;
    const totalCoinsEarned = totalReferred * 500;

    return {
      referralCode: code,
      totalReferred,
      totalCoinsEarned,
      hasUsedReferralCode,
      referredByCode,
    };
  } catch (err) {
    console.warn("getReferralStats fallback:", err);
    return {
      referralCode: code,
      totalReferred: 0,
      totalCoinsEarned: 0,
      hasUsedReferralCode,
      referredByCode,
    };
  }
}

/**
 * 🤝 Process Refer-a-Friend Reward:
 * 500 CampusCoins (₹5 Credit Value) for BOTH Referrer and Friend!
 */
export async function applyReferralCode(
  newUserId: string,
  inputCode: string
): Promise<{ success: boolean; message: string }> {
  const cleanCode = inputCode.trim().toUpperCase();
  if (!cleanCode) {
    throw new Error("Please enter a valid referral code.");
  }

  // 1. Check if new user already used a referral code
  const newUserRef = doc(db, "users", newUserId);
  const newUserSnap = await getDoc(newUserRef);

  if (newUserSnap.exists() && newUserSnap.data()?.referredBy) {
    throw new Error("You have already used a referral code.");
  }

  // 2. Find referrer user doc
  const q = query(collection(db, "users"), where("referralCode", "==", cleanCode));
  const snap = await getDocs(q);

  if (snap.empty) {
    throw new Error("Invalid referral code. Please check code and try again.");
  }

  const referrerDoc = snap.docs[0];
  const referrerId = referrerDoc.id;

  if (referrerId === newUserId) {
    throw new Error("You cannot use your own referral code.");
  }

  const REWARD_COINS = 500;
  const INR_VALUE = 5; // 500 CampusCoins = ₹5 Credit (100 Coins = ₹1)

  // 3. Credit Referrer Wallet (+500 Coins = ₹5)
  await getOrCreateWallet(referrerId);
  const referrerWalletRef = doc(db, WALLETS_COLLECTION, referrerId);
  await updateDoc(referrerWalletRef, {
    balance: increment(INR_VALUE),
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
    userId: referrerId,
    type: "credit",
    amount: INR_VALUE,
    description: `🤝 Refer-a-Friend Bonus (+500 CampusCoins)`,
    paymentMethod: "wallet",
    status: "success",
    transactionRef: `REF-${Date.now().toString().slice(-6)}`,
    createdAt: serverTimestamp(),
  });

  // 4. Credit New Friend Wallet (+500 Coins = ₹5)
  await getOrCreateWallet(newUserId);
  const newUserWalletRef = doc(db, WALLETS_COLLECTION, newUserId);
  await updateDoc(newUserWalletRef, {
    balance: increment(INR_VALUE),
    updatedAt: serverTimestamp(),
  });

  await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
    userId: newUserId,
    type: "credit",
    amount: INR_VALUE,
    description: `🤝 Referral Welcome Bonus (+500 CampusCoins)`,
    paymentMethod: "wallet",
    status: "success",
    transactionRef: `REF-${Date.now().toString().slice(-6)}`,
    createdAt: serverTimestamp(),
  });

  // 5. Mark referredBy on new user document
  await setDoc(newUserRef, { referredBy: referrerId }, { merge: true });

  return {
    success: true,
    message: `🎉 Success! You and your friend both earned 500 CampusCoins (₹5 Credit)!`,
  };
}
