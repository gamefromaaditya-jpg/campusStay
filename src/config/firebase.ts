import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, memoryLocalCache, enableNetwork } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyB_1fcXZ4ZX2vAuHw7evs8bHut7serbcrs",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "campusstay-fe970.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "campusstay-fe970",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "campusstay-fe970.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "1079208752336",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:1079208752336:web:253ef4c5a4e44122e81ad5",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-WPPNECKC16",
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Memory-only cache prevents IndexedDB offline lock errors
export const db = initializeFirestore(app, {
  localCache: memoryLocalCache(),
});

// Force online mode — kills "client is offline" errors
enableNetwork(db).catch(() => {});

export const storage = getStorage(app);

export const analytics = isSupported().then((yes) =>
  yes ? getAnalytics(app) : null
);
