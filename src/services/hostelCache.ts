import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "../config/firebase";
import type { HostelData } from "./hostel";

// In-Memory Cache Store for 0 Firestore Read Duplication
let memoryHostelCache: HostelData[] | null = null;
let lastCacheTime = 0;
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 Minutes TTL Cache

// Get Cached Hostels with 0 Firestore Reads if valid
export async function getCachedVerifiedHostels(forceRefresh = false): Promise<HostelData[]> {
  const now = Date.now();

  // Return from in-memory cache if valid
  if (!forceRefresh && memoryHostelCache && now - lastCacheTime < CACHE_TTL_MS) {
    return memoryHostelCache;
  }

  // Try sessionStorage cache first before network query
  if (!forceRefresh) {
    try {
      const stored = sessionStorage.getItem("cs_hostel_cache");
      const storedTime = sessionStorage.getItem("cs_hostel_cache_time");
      if (stored && storedTime && now - Number(storedTime) < CACHE_TTL_MS) {
        memoryHostelCache = JSON.parse(stored);
        lastCacheTime = Number(storedTime);
        return memoryHostelCache!;
      }
    } catch {
      // Fallthrough to Firestore query if parse error
    }
  }

  try {
    // Single Firestore query with verified & available filter
    const q = query(
      collection(db, "hostels"),
      where("verified", "==", true),
      limit(200) // Efficient limit safety
    );
    const snap = await getDocs(q);
    const all = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as HostelData);
    const verifiedOnly = all.filter((h) => h.available !== false);

    // Save to Cache
    memoryHostelCache = verifiedOnly;
    lastCacheTime = now;
    try {
      sessionStorage.setItem("cs_hostel_cache", JSON.stringify(verifiedOnly));
      sessionStorage.setItem("cs_hostel_cache_time", String(now));
    } catch {
      // Storage quota safety
    }

    return memoryHostelCache;
  } catch (err) {
    console.warn("getCachedVerifiedHostels:", err);
    return memoryHostelCache || [];
  }
}

// Invalidate Cache e.g. when an owner adds/edits a hostel
export function invalidateHostelCache() {
  memoryHostelCache = null;
  lastCacheTime = 0;
  try {
    sessionStorage.removeItem("cs_hostel_cache");
    sessionStorage.removeItem("cs_hostel_cache_time");
  } catch {
    // Ignore storage clear error
  }
}
