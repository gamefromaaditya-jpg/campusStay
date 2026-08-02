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

const WALLETS_COLLECTION = "wallets";
const TRANSACTIONS_COLLECTION = "transactions";

// Ensure wallet exists for user
export async function getOrCreateWallet(userId: string): Promise<UserWallet> {
  const ref = doc(db, WALLETS_COLLECTION, userId);
  const snap = await getDoc(ref);

  if (snap.exists()) {
    return snap.data() as UserWallet;
  }

  const initialWallet: UserWallet = {
    userId,
    balance: 1000, // ₹1,000 Sign-up Welcome Bonus!
    currency: "INR",
    updatedAt: serverTimestamp(),
  };

  await setDoc(ref, initialWallet);

  // Log initial welcome credit
  await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
    userId,
    type: "credit",
    amount: 1000,
    description: "🎁 Welcome Bonus Credits",
    paymentMethod: "wallet",
    status: "success",
    transactionRef: `BONUS-${Date.now()}`,
    createdAt: serverTimestamp(),
  });

  return initialWallet;
}

// Real-time wallet listener
export function onUserWallet(userId: string, callback: (wallet: UserWallet) => void): Unsubscribe {
  const ref = doc(db, WALLETS_COLLECTION, userId);
  return onSnapshot(ref, (snap) => {
    if (snap.exists()) {
      callback(snap.data() as UserWallet);
    } else {
      getOrCreateWallet(userId).then(callback);
    }
  });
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
  return onSnapshot(q, (snap) => {
    const txns = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as WalletTransaction);
    txns.sort((a, b) => {
      const tA = (a.createdAt as { seconds?: number })?.seconds || 0;
      const tB = (b.createdAt as { seconds?: number })?.seconds || 0;
      return tB - tA;
    });
    callback(txns);
  });
}

// Top up wallet with funds
export async function addFundsToWallet(
  userId: string,
  amount: number,
  paymentMethod: "upi" | "card" | "netbanking" | "razorpay",
  transactionRef: string
): Promise<void> {
  await getOrCreateWallet(userId);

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
}

// Pay using wallet balance safely
export async function payWithWallet(
  userId: string,
  amount: number,
  description: string
): Promise<boolean> {
  const wallet = await getOrCreateWallet(userId);

  if (wallet.balance < amount) {
    throw new Error(`Insufficient wallet balance. You have ₹${wallet.balance}, required ₹${amount}.`);
  }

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
}

// Request withdrawal (Owners / Students)
export async function requestWithdrawal(
  userId: string,
  amount: number,
  upiOrBankDetails: string
): Promise<void> {
  const wallet = await getOrCreateWallet(userId);

  if (wallet.balance < amount) {
    throw new Error("Insufficient balance for withdrawal.");
  }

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
}
