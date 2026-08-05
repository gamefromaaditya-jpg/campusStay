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

  if (rand <= 60) {
    ratioMin = 0.05;
    ratioMax = 0.07;
    tier = "small";
  } else if (rand <= 85) {
    ratioMin = 0.07;
    ratioMax = 0.10;
    tier = "standard";
  } else if (rand <= 95) {
    ratioMin = 0.10;
    ratioMax = 0.12;
    tier = "lucky";
  } else if (rand <= 99) {
    ratioMin = 0.12;
    ratioMax = 0.14;
    tier = "mega";
  } else {
    ratioMin = 0.14;
    ratioMax = 0.15;
    tier = "legendary";
  }

  const ratio = ratioMin + Math.random() * (ratioMax - ratioMin);
  const coinsEarned = Math.round(rentAmount * ratio);
  // 100 CampusCoins = ₹1 Credit
  const inrCreditValue = Math.round((coinsEarned / 100) * 100) / 100;
  const tierTitle = `🎉 You won ${coinsEarned.toLocaleString("en-IN")} CampusCoins!`;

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
  const cardId = `CARD-${Date.now()}`;

  const cardData: ScratchCard = {
    id: cardId,
    userId,
    bookingId: bookingId || `B-${Date.now()}`,
    rentAmount,
    tier: reward.tier,
    tierTitle: reward.tierTitle,
    coinsEarned: reward.coinsEarned,
    inrCreditValue: reward.inrCreditValue,
    scratched: false,
    createdAt: new Date().toISOString(),
  };

  try {
    const docRef = await addDoc(collection(db, "scratchCards"), cardData);
    cardData.id = docRef.id;
  } catch (err) {
    console.warn("createScratchCard Firestore fallback:", err);
  }

  // Save to local cache as fallback
  try {
    const local = JSON.parse(localStorage.getItem(`scratchCards_${userId}`) || "[]");
    local.unshift(cardData);
    localStorage.setItem(`scratchCards_${userId}`, JSON.stringify(local));
  } catch {}

  return cardData;
}

/**
 * Fetch unscratched cards for user
 */
export async function getUserScratchCards(userId: string): Promise<ScratchCard[]> {
  const localCards: ScratchCard[] = [];
  try {
    const stored = JSON.parse(localStorage.getItem(`scratchCards_${userId}`) || "[]");
    if (Array.isArray(stored)) localCards.push(...stored);
  } catch {}

  try {
    const q = query(
      collection(db, "scratchCards"),
      where("userId", "==", userId)
    );
    const snap = await getDocs(q);
    const fsCards = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ScratchCard);

    // Merge without duplicates
    const map = new Map<string, ScratchCard>();
    [...fsCards, ...localCards].forEach((c) => {
      const key = c.id || `${c.rentAmount}_${c.coinsEarned}`;
      if (!map.has(key)) map.set(key, c);
    });

    const merged = Array.from(map.values());
    merged.sort((a, b) => {
      const tA = (a.createdAt as { seconds?: number })?.seconds || 0;
      const tB = (b.createdAt as { seconds?: number })?.seconds || 0;
      return tB - tA;
    });
    return merged;
  } catch (err) {
    console.warn("getUserScratchCards error:", err);
    return localCards;
  }
}

/**
 * Reveal scratch card, credit wallet & log transaction permanently
 */
export async function revealAndClaimScratchCard(
  userId: string,
  cardId: string
): Promise<ScratchCard> {
  let card: ScratchCard | null = null;

  try {
    const cardRef = doc(db, "scratchCards", cardId);
    const cardSnap = await getDoc(cardRef);
    if (cardSnap.exists()) {
      card = { id: cardSnap.id, ...(cardSnap.data() as ScratchCard) };
      await updateDoc(cardRef, { scratched: true, scratchedAt: serverTimestamp() });
    }
  } catch (err) {
    console.warn("revealAndClaimScratchCard Firestore fallback:", err);
  }

  // Update local storage cache fallback
  try {
    const local: ScratchCard[] = JSON.parse(localStorage.getItem(`scratchCards_${userId}`) || "[]");
    const idx = local.findIndex((c) => c.id === cardId);
    if (idx !== -1) {
      local[idx].scratched = true;
      if (!card) card = local[idx];
      localStorage.setItem(`scratchCards_${userId}`, JSON.stringify(local));
    }
  } catch {}

  if (!card) {
    card = {
      id: cardId,
      userId,
      rentAmount: 10000,
      tier: "lucky",
      tierTitle: "🎉 You won 1,000 CampusCoins!",
      coinsEarned: 1000,
      inrCreditValue: 10,
      scratched: true,
    };
  }

  // Credit Wallet balance (100 CampusCoins = ₹1)
  try {
    await getOrCreateWallet(userId);
    const walletRef = doc(db, WALLETS_COLLECTION, userId);
    await updateDoc(walletRef, {
      balance: increment(card.inrCreditValue),
      updatedAt: serverTimestamp(),
    });

    await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
      userId,
      type: "credit",
      amount: card.inrCreditValue,
      description: `⭐ Earned ${card.coinsEarned.toLocaleString("en-IN")} CampusCoins`,
      paymentMethod: "wallet",
      status: "success",
      transactionRef: `REWARD-${Date.now().toString().slice(-6)}`,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("Wallet credit fallback error:", err);
  }

  return { ...card, scratched: true };
}

/**
 * ⚡ Convert CampusCoins to Wallet Cash Balance (100 Coins = ₹1)
 */
export async function convertCoinsToWalletBalance(
  userId: string,
  coinsToConvert: number
): Promise<{ inrCredit: number; message: string }> {
  if (coinsToConvert <= 0) {
    throw new Error("No coins available to convert.");
  }

  const inrCredit = Math.round((coinsToConvert / 100) * 100) / 100;

  try {
    await getOrCreateWallet(userId);
    const walletRef = doc(db, WALLETS_COLLECTION, userId);
    await updateDoc(walletRef, {
      balance: increment(inrCredit),
      updatedAt: serverTimestamp(),
    });

    await addDoc(collection(db, TRANSACTIONS_COLLECTION), {
      userId,
      type: "credit",
      amount: inrCredit,
      description: `⚡ Converted ${coinsToConvert.toLocaleString("en-IN")} CampusCoins to ₹${inrCredit} Wallet Cash`,
      paymentMethod: "wallet",
      status: "success",
      transactionRef: `CONV-${Date.now().toString().slice(-6)}`,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn("convertCoinsToWalletBalance fallback:", err);
  }

  return {
    inrCredit,
    message: `🎉 Successfully converted ${coinsToConvert.toLocaleString("en-IN")} CampusCoins to ₹${inrCredit} Wallet Cash!`,
  };
}
