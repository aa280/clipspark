import { S3Client, GetObjectCommand, PutObjectCommand, HeadObjectCommand, DeleteObjectsCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { createReadStream, createWriteStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { pipeline } from 'node:stream/promises';

let client;
const s3 = () => (client ??= new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
  // Without this the SDK adds checksums that break browser uploads to R2.
  requestChecksumCalculation: 'WHEN_REQUIRED',
  responseChecksumValidation: 'WHEN_REQUIRED',
}));
const Bucket = () => process.env.R2_BUCKET;

export const uploadUrl = (Key, ContentType) =>
  getSignedUrl(s3(), new PutObjectCommand({ Bucket: Bucket(), Key, ContentType }), { expiresIn: 900 });

export const downloadUrl = (Key, filename) =>
  getSignedUrl(s3(), new GetObjectCommand({
    Bucket: Bucket(), Key,
    ...(filename ? { ResponseContentDisposition: `attachment; filename="${filename}"` } : {}),
  }), { expiresIn: 3600 });

export const sizeOf = async (Key) => (await s3().send(new HeadObjectCommand({ Bucket: Bucket(), Key }))).ContentLength;

export async function download(Key, file) {
  const res = await s3().send(new GetObjectCommand({ Bucket: Bucket(), Key }));
  await pipeline(res.Body, createWriteStream(file));
}

export async function upload(Key, file, ContentType) {
  await s3().send(new PutObjectCommand({
    Bucket: Bucket(), Key, ContentType, Body: createReadStream(file), ContentLength: (await stat(file)).size,
  }));
}

export async function remove(keys) {
  const Objects = keys.filter(Boolean).map((Key) => ({ Key }));
  if (Objects.length) await s3().send(new DeleteObjectsCommand({ Bucket: Bucket(), Delete: { Objects } }));
}
