import { deleteObject, getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { isFirebaseConfigured, storage } from '../lib/firebase';

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_DOCUMENT_TYPES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/csv',
  'text/plain',
]);

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 100);
}

export interface UploadedFileResult {
  storagePath: string;
  downloadUrl: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
}

export async function uploadMemberPhoto(
  districtId: string,
  assemblyId: string,
  memberId: string,
  file: File
): Promise<UploadedFileResult> {
  if (!isFirebaseConfigured() || !storage) {
    throw new Error('Firebase Storage is not configured.');
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, WebP, or GIF images are allowed.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Member photograph must be 2 MB or smaller.');
  }
  const safeName = sanitizeFileName(file.name || 'photo.jpg');
  const storagePath = `members/${districtId}/${assemblyId}/${memberId}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const downloadUrl = await getDownloadURL(storageRef);
  return {
    storagePath,
    downloadUrl,
    fileName: file.name,
    fileType: file.type,
    fileSizeBytes: file.size,
  };
}

export async function uploadBrandingLogo(file: File): Promise<UploadedFileResult> {
  if (!isFirebaseConfigured() || !storage) {
    throw new Error('Firebase Storage is not configured.');
  }
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, WebP, or GIF logo files are allowed.');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('Logo image must be 2 MB or smaller.');
  }
  const safeName = sanitizeFileName(file.name || 'logo.png');
  const storagePath = `branding/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, file, { contentType: file.type });
  const downloadUrl = await getDownloadURL(storageRef);
  return {
    storagePath,
    downloadUrl,
    fileName: file.name,
    fileType: file.type,
    fileSizeBytes: file.size,
  };
}

export async function uploadOfficialDocument(
  districtId: string,
  assemblyId: string | undefined,
  docId: string,
  file: File
): Promise<UploadedFileResult> {
  if (!isFirebaseConfigured() || !storage) {
    throw new Error('Firebase Storage is not configured.');
  }
  if (file.type && !ALLOWED_DOCUMENT_TYPES.has(file.type)) {
    throw new Error('Unsupported document file type. Upload PDF, Word, Excel, CSV, TXT, or image files.');
  }
  if (file.size > MAX_DOCUMENT_BYTES) {
    throw new Error('Document exceeds the 10 MB upload limit.');
  }
  const safeName = sanitizeFileName(file.name || 'document');
  const scope = assemblyId ? `${districtId}/${assemblyId}` : `${districtId}/district`;
  const storagePath = `documents/${scope}/${docId}_${safeName}`;
  const storageRef = ref(storage, storagePath);
  await uploadBytes(storageRef, file, { contentType: file.type || 'application/octet-stream' });
  const downloadUrl = await getDownloadURL(storageRef);
  return {
    storagePath,
    downloadUrl,
    fileName: file.name,
    fileType: file.type || 'application/octet-stream',
    fileSizeBytes: file.size,
  };
}

export async function deleteStoredFile(storagePath: string): Promise<void> {
  if (!isFirebaseConfigured() || !storage || !storagePath) return;
  await deleteObject(ref(storage, storagePath));
}
