import {
  ref,
  uploadBytes,
  getDownloadURL,
  deleteObject,
  listAll,
} from "firebase/storage";
import { storage } from "../config/firebase";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB
const MAX_DOC_SIZE = 10 * 1024 * 1024;  // 10 MB

function validateImage(file: File) {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type))
    throw new Error(`Invalid type: ${file.type}. Allowed: JPEG, PNG, WebP`);
  if (file.size > MAX_IMAGE_SIZE)
    throw new Error(`File too large (${(file.size / 1024 / 1024).toFixed(1)} MB). Max 5 MB.`);
}

function validateDocument(file: File) {
  const allowed = [...ALLOWED_IMAGE_TYPES, "application/pdf"];
  if (!allowed.includes(file.type))
    throw new Error(`Invalid type. Allowed: JPEG, PNG, WebP, PDF`);
  if (file.size > MAX_DOC_SIZE)
    throw new Error(`File too large. Max 10 MB.`);
}

// ── Profile Images ──
export async function uploadProfileImage(uid: string, file: File): Promise<string> {
  validateImage(file);
  const ext = file.name.split(".").pop();
  const imageRef = ref(storage, `profile-images/${uid}/avatar.${ext}`);
  await uploadBytes(imageRef, file);
  return getDownloadURL(imageRef);
}

// ── Room / Hostel Images ──
export async function uploadRoomImage(propertyId: string, file: File): Promise<string> {
  validateImage(file);
  const imageRef = ref(storage, `room-images/${propertyId}/${crypto.randomUUID()}`);
  await uploadBytes(imageRef, file);
  return getDownloadURL(imageRef);
}

export async function uploadHostelImage(hostelId: string, file: File): Promise<string> {
  validateImage(file);
  const imageRef = ref(storage, `hostels/${hostelId}/photos/${crypto.randomUUID()}`);
  await uploadBytes(imageRef, file);
  return getDownloadURL(imageRef);
}

// ── Documents (KYC, Agreements) ──
export async function uploadDocument(userId: string, file: File, folder = "documents"): Promise<string> {
  validateDocument(file);
  const docRef = ref(storage, `${folder}/${userId}/${crypto.randomUUID()}`);
  await uploadBytes(docRef, file);
  return getDownloadURL(docRef);
}

// ── KYC Govt ID Proof Upload ──
export async function uploadKYCDocument(userId: string, file: File): Promise<string> {
  const allowed = [...ALLOWED_IMAGE_TYPES, "application/pdf"];
  if (!allowed.includes(file.type))
    throw new Error("Invalid type. Allowed: JPEG, PNG, WebP, PDF");
  if (file.size > 400 * 1024)
    throw new Error("File too large. Max 400 KB.");
  const ext = file.name.split(".").pop() || "pdf";
  const fileName = `govt_id_proof_${Date.now()}.${ext}`;
  const docRef = ref(storage, `kyc-documents/${userId}/${fileName}`);
  await uploadBytes(docRef, file, {
    customMetadata: { originalName: file.name, uploadedBy: userId },
  });
  return getDownloadURL(docRef);
}

// ── Delete ──
export async function deleteFile(path: string) {
  await deleteObject(ref(storage, path));
}

// ── List files in folder ──
export async function listFiles(folder: string): Promise<string[]> {
  const listRef = ref(storage, folder);
  const res = await listAll(listRef);
  return Promise.all(res.items.map((item) => getDownloadURL(item)));
}
