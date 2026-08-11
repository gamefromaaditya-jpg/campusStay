#!/usr/bin/env node

/**
 * CampusStay — Set Firebase Admin Custom Claim
 *
 * Usage:
 *   node scripts/set-admin-claim.mjs <USER_UID>
 *
 * Prerequisites:
 *   1. Install Firebase Admin SDK:  npm install firebase-admin
 *   2. Download your Firebase service account key from:
 *      Firebase Console → Project Settings → Service Accounts → Generate New Private Key
 *   3. Set the environment variable:
 *      export GOOGLE_APPLICATION_CREDENTIALS="path/to/serviceAccountKey.json"
 *
 * This script sets { admin: true } as a custom claim on the specified Firebase Auth user.
 * The Firestore and Storage security rules check request.auth.token.admin == true.
 */

import { initializeApp, cert, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";

const uid = process.argv[2];

if (!uid) {
  console.error("Usage: node scripts/set-admin-claim.mjs <USER_UID>");
  console.error("\nTo find a user's UID:");
  console.error("  1. Go to Firebase Console → Authentication → Users");
  console.error("  2. Copy the User UID column value");
  process.exit(1);
}

if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
  console.error("ERROR: GOOGLE_APPLICATION_CREDENTIALS environment variable not set.");
  console.error("\nDownload your service account key from:");
  console.error("  Firebase Console → Project Settings → Service Accounts → Generate New Private Key");
  console.error("\nThen set the env var:");
  console.error('  export GOOGLE_APPLICATION_CREDENTIALS="path/to/serviceAccountKey.json"');
  process.exit(1);
}

// Initialize Firebase Admin
if (getApps().length === 0) {
  initializeApp();
}

const auth = getAuth();

try {
  // Set admin claim
  await auth.setCustomUserClaims(uid, { admin: true });

  // Verify it was set
  const user = await auth.getUser(uid);
  console.log(`\n✅ Admin claim set successfully for user:`);
  console.log(`   UID:   ${user.uid}`);
  console.log(`   Email: ${user.email || "(no email)"}`);
  console.log(`   Name:  ${user.displayName || "(no name)"}`);
  console.log(`   Claims: ${JSON.stringify(user.customClaims)}`);
  console.log(`\nThe user must sign out and sign back in for the claim to take effect.`);
} catch (error) {
  console.error(`\n❌ Failed to set admin claim:`, error.message);
  process.exit(1);
}
