import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  increment,
  type Unsubscribe,
} from "firebase/firestore";
import { db } from "../config/firebase";

export interface WalletTransaction {
  id?: string;
  userId: string;
  type: "credit" | "debit" | "refund" | "withdrawal";
  amount: number;
  description: string;
  paymentMethod: "upi" | "card" | "netbanking" | "wallet" | "razorpay";
  status: "success" | "pending" | "failed";
  transactionRef?: string;
  createdAt?: unknown;
}

export interface UserWallet {
  userId: string;
  balance: number;
  currency: string;
  updatedAt?: unknown;
}

export const WALLETS_COLLECTION = "wallets";
export const TRANSACTIONS_COLLECTION = "transactions";

// Ensure wallet exists for user
export async function getOrCreateWallet(userId: string): Promise<UserWallet> {
  const ref = doc(db, WALLETS_COLLECTION, userId);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    return snap.data() as UserWallet;
  }

  const initialWallet: UserWallet = {
    userId,
    balance: 0,
    currency: "INR",
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, initialWallet);
  return initialWallet;
}

// Real-time wallet listener
export function onUserWallet(userId: string, callback: (wallet: UserWallet) => void): Unsubscribe {
  const ref = doc(db, WALLETS_COLLECTION, userId);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        callback(snap.data() as UserWallet);
      } else {
        getOrCreateWallet(userId).then(callback).catch(() => callback({ userId, balance: 0, currency: "INR" }));
      }
    },
    (err) => {
      console.warn("onUserWallet error:", err);
      callback({ userId, balance: 0, currency: "INR" });
    }
  );
}

// Real-time transactions listener
export function onUserTransactions(
  userId: string,
  callback: (transactions: WalletTransaction[]) => void
): Unsubscribe {
  const q = query(
    collection(db, TRANSACTIONS_COLLECTION),
    where("userId", "==", userId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const txns = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as WalletTransaction);
      txns.sort((a, b) => {
        const tA = (a.createdAt as { seconds?: number })?.seconds || 0;
        const tB = (b.createdAt as { seconds?: number })?.seconds || 0;
        return tB - tA;
      });
      callback(txns);
    },
    (err) => {
      console.warn("onUserTransactions error:", err);
      callback([]);
    }
  );
}

// Claim one-time ₹500 welcome bonus for new accounts
// TODO: Production Backend / Firebase Cloud Function required for server-side wallet balance updates & transaction logging
export async function claimWelcomeBonus(userId: string): Promise<void> {
  const walletRef = doc(db, WALLETS_COLLECTION, userId);
  const snap = await getDoc(walletRef);
  if (snap.exists() && snap.data()?.claimedBonus) {
    throw new Error("Welcome bonus has already been claimed for this account.");
  }

  await getOrCreateWallet(userId);
  try {
    await updateDoc(walletRef, {
      balance: increment(500),
      claimedBonus: true,
      updatedAt: serverTimestamp(),
    });

    await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
      userId,
      type: "credit",
      amount: 500,
      description: "🎁 CampusStay First-Time Student Welcome Credit",
      paymentMethod: "wallet",
      status: "success",
      transactionRef: `BONUS-${Date.now()}`,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("[Production Security] Client-side wallet balance write blocked. A Cloud Function endpoint is required for wallet top-ups.", err);
    throw new Error("Wallet balance modification requires a secure Cloud Function backend.");
  }
}

// Top up wallet with funds
// TODO: Production Backend / Firebase Cloud Function required for payment verification & wallet balance updates
export async function addFundsToWallet(
  userId: string,
  amount: number,
  paymentMethod: "upi" | "card" | "netbanking" | "razorpay",
  transactionRef: string
): Promise<void> {
  if (amount <= 0) {
    throw new Error("Top up amount must be greater than zero.");
  }
  await getOrCreateWallet(userId);

  try {
    // 1. Update wallet balance
    const walletRef = doc(db, WALLETS_COLLECTION, userId);
    await updateDoc(walletRef, {
      balance: increment(amount),
      updatedAt: serverTimestamp(),
    });

    // 2. Log transaction
    await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
      userId,
      type: "credit",
      amount,
      description: `💳 Added funds via ${paymentMethod.toUpperCase()}`,
      paymentMethod,
      status: "success",
      transactionRef,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("[Production Security] Client-side wallet top-up blocked by Firestore Security Rules. Payment verification must run via Cloud Function.", err);
    throw new Error("Wallet top-up requires server-side payment verification (Cloud Function).");
  }
}

// Pay using wallet balance safely
// TODO: Production Backend / Firebase Cloud Function required for atomic wallet payments
export async function payWithWallet(
  userId: string,
  amount: number,
  description: string
): Promise<boolean> {
  const wallet = await getOrCreateWallet(userId);

  if (wallet.balance < amount) {
    throw new Error(`Insufficient wallet balance. You have ₹${wallet.balance}, required ₹${amount}.`);
  }

  try {
    // 1. Deduct balance
    const walletRef = doc(db, WALLETS_COLLECTION, userId);
    await updateDoc(walletRef, {
      balance: increment(-amount),
      updatedAt: serverTimestamp(),
    });

    // 2. Log transaction
    await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
      userId,
      type: "debit",
      amount,
      description,
      paymentMethod: "wallet",
      status: "success",
      transactionRef: `PAY-${Date.now()}`,
      createdAt: serverTimestamp(),
    });

    return true;
  } catch (err) {
    console.warn("[Production Security] Client-side wallet payment write blocked by security rules. Cloud Function endpoint required.", err);
    throw new Error("Wallet payment processing requires server-side Cloud Function execution.");
  }
}

// Request withdrawal (Owners / Students)
// TODO: Production Backend / Firebase Cloud Function required for processing withdrawal requests
export async function requestWithdrawal(
  userId: string,
  amount: number,
  upiOrBankDetails: string
): Promise<void> {
  const wallet = await getOrCreateWallet(userId);

  if (wallet.balance < amount) {
    throw new Error("Insufficient balance for withdrawal.");
  }

  try {
    // 1. Deduct balance
    const walletRef = doc(db, WALLETS_COLLECTION, userId);
    await updateDoc(walletRef, {
      balance: increment(-amount),
      updatedAt: serverTimestamp(),
    });

    // 2. Log withdrawal request
    await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
      userId,
      type: "withdrawal",
      amount,
      description: `🏦 Withdrawal Request to (${upiOrBankDetails})`,
      paymentMethod: "upi",
      status: "pending",
      transactionRef: `WDR-${Date.now()}`,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("[Production Security] Client-side withdrawal write blocked by security rules. Cloud Function endpoint required.", err);
    throw new Error("Withdrawal request requires server-side Cloud Function processing.");
  }
}
