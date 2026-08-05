import {
  doc,
  getDoc,
  setDoc,
  collection,
  addDoc,
  getDocs,
  query,
  where,
  updateDoc,
  serverTimestamp,
  increment,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { WALLETS_COLLECTION, TRANSACTIONS_COLLECTION, getOrCreateWallet } from "./wallet";

export interface ScratchCard {
  id?: string;
  userId: string;
  bookingId?: string;
  rentAmount: number;
  tier: "small" | "standard" | "lucky" | "mega" | "legendary";
  tierTitle: string;
  coinsEarned: number;
  inrCreditValue: number;
  scratched: boolean;
  createdAt?: unknown;
  scratchedAt?: unknown;
}

/**
 * 🎯 Weighted Tier Selection Algorithm:
 * Small (60%): 0.05x - 0.07x
 * Standard (25%): 0.07x - 0.10x
 * Lucky (10%): 0.10x - 0.12x
 * Mega (4%): 0.12x - 0.14x
 * Legendary (1%): 0.14x - 0.15x
 */
export function calculateReward(rentAmount: number): {
  tier: ScratchCard["tier"];
  tierTitle: string;
  coinsEarned: number;
  inrCreditValue: number;
} {
  const rand = Math.random() * 100;
  let ratioMin = 0.05;
  let ratioMax = 0.07;
  let tier: ScratchCard["tier"] = "small";
  let tierTitle = "🎉 Congratulations!";

  if (rand <= 60) {
    // Small Reward (60%)
    ratioMin = 0.05;
    ratioMax = 0.07;
    tier = "small";
    tierTitle = "🎉 Congratulations!";
  } else if (rand <= 85) {
    // Standard Reward (25%)
    ratioMin = 0.07;
    ratioMax = 0.10;
    tier = "standard";
    tierTitle = "✨ Standard Reward!";
  } else if (rand <= 95) {
    // Lucky Reward (10%)
    ratioMin = 0.10;
    ratioMax = 0.12;
    tier = "lucky";
    tierTitle = "🌟 Lucky Reward!";
  } else if (rand <= 99) {
    // Mega Reward (4%)
    ratioMin = 0.12;
    ratioMax = 0.14;
    tier = "mega";
    tierTitle = "💎 Mega Reward!";
  } else {
    // Legendary Reward (1%)
    ratioMin = 0.14;
    ratioMax = 0.15;
    tier = "legendary";
    tierTitle = "🏆 Legendary Reward!";
  }

  const ratio = ratioMin + Math.random() * (ratioMax - ratioMin);
  const coinsEarned = Math.round(rentAmount * ratio);
  // 100 CampusCoins = ₹1 Credit
  const inrCreditValue = Math.round((coinsEarned / 100) * 100) / 100;

  return { tier, tierTitle, coinsEarned, inrCreditValue };
}

/**
 * Server Protocol: Generate and store scratch card BEFORE user scratches
 */
export async function createScratchCard(
  userId: string,
  rentAmount: number,
  bookingId?: string
): Promise<ScratchCard> {
  const reward = calculateReward(rentAmount);

  const cardData: Omit<ScratchCard, "id"> = {
    userId,
    bookingId: bookingId || `B-${Date.now()}`,
    rentAmount,
    tier: reward.tier,
    tierTitle: reward.tierTitle,
    coinsEarned: reward.coinsEarned,
    inrCreditValue: reward.inrCreditValue,
    scratched: false,
    createdAt: serverTimestamp(),
  };

  const docRef = await addDoc(collection(db, "scratchCards"), cardData);
  return { id: docRef.id, ...cardData };
}

/**
 * Fetch unscratched cards for user
 */
export async function getUserScratchCards(userId: string): Promise<ScratchCard[]> {
  try {
    const q = query(
      collection(db, "scratchCards"),
      where("userId", "==", userId)
    );
    const snap = await getDocs(q);
    const cards = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ScratchCard);
    cards.sort((a, b) => {
      const tA = (a.createdAt as { seconds?: number })?.seconds || 0;
      const tB = (b.createdAt as { seconds?: number })?.seconds || 0;
      return tB - tA;
    });
    return cards;
  } catch (err) {
    console.warn("getUserScratchCards error:", err);
    return [];
  }
}

/**
 * Reveal scratch card, credit wallet & log transaction permanently
 */
export async function revealAndClaimScratchCard(
  userId: string,
  cardId: string
): Promise<ScratchCard> {
  const cardRef = doc(db, "scratchCards", cardId);
  const cardSnap = await getDoc(cardRef);

  if (!cardSnap.exists()) {
    throw new Error("Scratch card not found.");
  }

  const card = cardSnap.data() as ScratchCard;
  if (card.scratched) {
    return { id: cardSnap.id, ...card };
  }

  // 1. Mark scratched
  await updateDoc(cardRef, {
    scratched: true,
    scratchedAt: serverTimestamp(),
  });

  // 2. Credit Wallet balance (100 CampusCoins = ₹1)
  await getOrCreateWallet(userId);
  const walletRef = doc(db, WALLETS_COLLECTION, userId);
  await updateDoc(walletRef, {
    balance: increment(card.inrCreditValue),
    updatedAt: serverTimestamp(),
  });

  // 3. Log transaction
  await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
    userId,
    type: "credit",
    amount: card.inrCreditValue,
    description: `⭐ Earned ${card.coinsEarned.toLocaleString("en-IN")} CampusCoins (${card.tierTitle})`,
    paymentMethod: "wallet",
    status: "success",
    transactionRef: `REWARD-${Date.now().toString().slice(-6)}`,
    createdAt: serverTimestamp(),
  });

  return { ...card, id: cardSnap.id, scratched: true };
}
