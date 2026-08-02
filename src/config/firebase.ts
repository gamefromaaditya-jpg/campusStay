import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, memoryLocalCache, enableNetwork } from "firebase/firestore";
import { getStorage } from "firebase/storage";
import { getAnalytics, isSupported } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyB_1fcXZ4ZX2vAuHw7evs8bHut7serbcrs",
  authDomain: "campusstay-fe970.firebaseapp.com",
  projectId: "campusstay-fe970",
  storageBucket: "campusstay-fe970.firebasestorage.app",
  messagingSenderId: "1079208752336",
  appId: "1:1079208752336:web:253ef4c5a4e44122e81ad5",
  measurementId: "G-WPPNECKC16",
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
