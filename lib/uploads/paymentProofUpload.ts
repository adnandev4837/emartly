import fs from 'fs/promises';
import path from 'path';

export const ALLOWED_PAYMENT_PROOF_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'application/pdf',
]);

export const MAX_PAYMENT_PROOF_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export interface SavedPaymentProofFile {
  proofUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
}

/**
 * Validates and persists a bank-transfer payment screenshot/PDF receipt to `/public/uploads/payment-proofs/<storeId>/`.
 */
export async function savePaymentProofFile(
  storeId: string,
  file: File
): Promise<SavedPaymentProofFile> {
  if (!file || typeof file.arrayBuffer !== 'function') {
    throw new Error('Payment proof file is required.');
  }

  if (file.size <= 0) {
    throw new Error('Uploaded payment proof file is empty.');
  }

  if (file.size > MAX_PAYMENT_PROOF_FILE_SIZE_BYTES) {
    throw new Error('Payment proof file exceeds the maximum allowed size of 10MB.');
  }

  const mimeType = (file.type || '').toLowerCase();
  if (!mimeType || !ALLOWED_PAYMENT_PROOF_MIME_TYPES.has(mimeType)) {
    throw new Error(
      'Invalid proof file format. Allowed formats: JPG, PNG, WEBP, or PDF.'
    );
  }

  const safeStoreDir = storeId.replace(/[^a-zA-Z0-9_-]/g, '');
  const safeBaseName = (file.name || 'payment-proof')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 80);
  const filename = `${Date.now()}-${safeBaseName}`;

  const uploadDir = path.join(
    process.cwd(),
    'public',
    'uploads',
    'payment-proofs',
    safeStoreDir
  );
  await fs.mkdir(uploadDir, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(uploadDir, filename), buffer);

  return {
    proofUrl: `/uploads/payment-proofs/${safeStoreDir}/${filename}`,
    fileName: file.name || filename,
    mimeType,
    fileSize: file.size,
  };
}
