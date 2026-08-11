# CampusStay — Project Memory

## Stack
- **Frontend**: React 19 + TypeScript 6.0 + Vite 8 (Rolldown)
- **Backend**: Firebase (Firestore, Auth, Storage, Analytics)
- **Router**: react-router-dom v7
- **Icons**: lucide-react
- **Styling**: Vanilla CSS (no Tailwind)
- **Package Manager**: npm

## Repository Structure
```
src/
├── App.tsx              # Routes with React.lazy() code splitting
├── config/firebase.ts   # Firebase init (env vars + hardcoded fallbacks)
├── context/
│   ├── AuthContext.tsx   # Auth state, admin via custom claims
│   └── ThemeContext.tsx  # Dark/light mode
├── services/            # All Firestore CRUD operations
│   ├── auth.ts          # Sign-in/up, owner/admin management
│   ├── booking.ts       # Booking CRUD
│   ├── chat.ts          # Real-time chat
│   ├── college.ts       # College directory
│   ├── enquiry.ts       # Student→Owner enquiries
│   ├── favorites.ts     # Hostel favorites
│   ├── firestore.ts     # Generic Firestore helpers (chat, presence)
│   ├── hostel.ts        # Hostel + Room CRUD
│   ├── hostelCache.ts   # Client-side hostel cache
│   ├── notification.ts  # Push notifications
│   ├── ownerPayout.ts   # Owner payment tracking
│   ├── referral.ts      # Referral code system
│   ├── review.ts        # Hostel reviews
│   ├── rewards.ts       # Scratch card rewards
│   ├── storage.ts       # Firebase Storage uploads
│   └── wallet.ts        # Wallet balance + transactions
├── pages/               # 17 page components (all lazy-loaded)
├── components/          # Reusable UI components
└── types/               # TypeScript interfaces
```

## Security Architecture

### Admin Authorization
- **Method**: Firebase Custom Claims (`token.admin == true`)
- **Setup**: Run `node scripts/set-admin-claim.mjs <USER_UID>` with service account credentials
- **Enforcement**: Both Firestore rules AND frontend AuthContext check the claim
- **Previous (removed)**: Hardcoded `ADMIN_EMAILS` array — insecure, frontend-only

### Firestore Rules Logic
| Collection | Public Read | Write Access | Key Constraints |
|---|---|---|---|
| `/users/{uid}` | No (self + admin) | Self (no protected fields) or admin | Cannot self-change: role, verified, verificationStatus, status, uid |
| `/hostels/{hostelId}` | ✅ Yes | Owner (ownerId match) or admin | ownerId immutable on update |
| `/rooms/{roomId}` | ✅ Yes | Hostel owner (via Firestore lookup) or admin | hostelId immutable; create requires owning the referenced hostel |
| `/bookings/{bookingId}` | Self (student or hostel owner) | Student creates for self; student/owner updates | studentId, hostelId immutable; status must be "confirmed" on create |
| `/wallets/{uid}` | Self only | Create with zero balance only; updates admin-only | Prevents client-side balance manipulation |
| `/transactions/{txnId}` | Self only | Admin/server only | Clients cannot forge payment records |
| `/chats/{chatId}` | Participants only | Participants only; senderId must match auth | Messages immutable after creation |
| `/favorites/{favId}` | Self only | Self only | userId must match auth uid |
| `/reviews/{reviewId}` | ✅ Yes | Author creates/edits; admin deletes | studentId must match; rating 1-5 validated |
| `/notifications/{notifId}` | Self only | Self marks read; admin/system creates | userId-scoped |
| `/complaints/{id}` | Student/owner/admin | Student creates; all involved parties update | studentId must match on create |
| `/colleges/{id}` | ✅ Yes | Admin only | — |
| `/scratchCards/{id}` | Self only | Admin creates; user can only mark scratched | coinsEarned immutable |
| `/enquiries/{id}` | Student/owner/admin | Student creates; owner/admin manages | studentId must match on create |
| `/ownerPayouts/{id}` | Owner only | Admin only | — |

### Storage Rules
- Profile images: owner-only writes, public read
- Room images: hostel owner verified via Firestore cross-check
- KYC/verification docs: private (owner + admin read)
- Receipts: admin/server only
- MIME validation: jpeg/png/gif/webp for images; +pdf for documents
- Size limits: 5MB images, 10MB documents

## Fix History

### 2026-08-11: Production Readiness Overhaul
| # | Category | Fix | Status |
|---|---|---|---|
| 1 | Security | Firestore rules rewritten with per-collection ownership checks | ✅ Done |
| 2 | Security | Storage rules hardened with Firestore cross-checks for hostel ownership | ✅ Done |
| 3 | Security | Admin auth switched from hardcoded emails to Firebase Custom Claims | ✅ Done |
| 4 | Security | Removed DEFAULT_OWNERS containing real Aadhaar/PAN/bank account numbers | ✅ Done |
| 5 | Security | Self-registration forced to "student" role regardless of input | ✅ Done |
| 6 | Security | Wallet writes restricted to admin/server (prevents client-side balance manipulation) | ✅ Done |
| 7 | Security | Transaction creation restricted to admin/server only | ✅ Done |
| 8 | Security | Chat messages: senderId must match authenticated user | ✅ Done |
| 9 | Security | Removed localStorage-based user deletion tracking | ✅ Done |
| 10 | Performance | Route-based code splitting (React.lazy + Suspense) for all 17 pages | ✅ Done |
| 11 | Performance | Vite manual chunks: firebase (588kB) + vendor (229kB) separated from app | ✅ Done |
| 12 | UX | Added PageLoader spinner for route transitions and auth loading | ✅ Done |
| 13 | Bug | Fixed Room type comparison `"four"` → `"quad"` in PropertyDetail.tsx | ✅ Done |
| 14 | Bug | Fixed TypeScript `never` type error in room label fallback | ✅ Done |
| 15 | Config | Created vite.config.ts (was missing) | ✅ Done |
| 16 | Config | Added @vitejs/plugin-react dev dependency | ✅ Done |
| 17 | Admin | Created `scripts/set-admin-claim.mjs` for Firebase admin setup | ✅ Done |

## Manual Setup Steps Required

### 1. Set Admin Custom Claim
```bash
npm install firebase-admin  # one-time
export GOOGLE_APPLICATION_CREDENTIALS="path/to/serviceAccountKey.json"
node scripts/set-admin-claim.mjs <YOUR_ADMIN_USER_UID>
```
The admin user must sign out and back in after the claim is set.

### 2. Deploy Security Rules
```bash
firebase deploy --only firestore:rules,storage
```

### 3. Create Required Firestore Indexes
Check the Firebase Console for any composite index warnings and create them as prompted.

## Known Limitations
1. **Wallet/Transaction writes**: Currently locked to admin-only in rules. The demo flow for wallet top-up, rewards, and referrals will fail for non-admin users until Cloud Functions are implemented to handle these operations server-side.
2. **Firebase chunk size**: The Firebase SDK chunk is ~588kB. This is the full SDK and cannot be reduced further without switching to modular tree-shaking (already in use).
3. **Demo hostels**: `DEFAULT_HOSTELS` in `hostel.ts` still contains mock hostels for empty-state display. These are not sensitive data.
