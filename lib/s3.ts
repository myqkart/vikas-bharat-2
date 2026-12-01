import {
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "crypto";

const REQUIRED = [
  "AWS_REGION",
  "AWS_S3_BUCKET",
] as const;

function requireEnv(name: string) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function assertS3Config() {
  for (const key of REQUIRED) {
    requireEnv(key);
  }
}

export function getS3Bucket() {
  return requireEnv("AWS_S3_BUCKET");
}

export function getS3Client() {
  assertS3Config();

  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();

  return new S3Client({
    region: requireEnv("AWS_REGION"),
    ...(accessKeyId && secretAccessKey
      ? {
          credentials: {
            accessKeyId,
            secretAccessKey,
          },
        }
      : {}),
  });
}

export const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export const ALLOWED_RESUME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export function isResumeFileName(name: string) {
  const lower = name.toLowerCase();
  return (
    lower.endsWith(".pdf") || lower.endsWith(".doc") || lower.endsWith(".docx")
  );
}

export function isAllowedResumeType(type: string, name: string) {
  return ALLOWED_RESUME_TYPES.has(type) || isResumeFileName(name);
}

export function resumeExtension(name: string, type: string) {
  const fromName = name.split(".").pop()?.toLowerCase();
  if (fromName === "pdf" || fromName === "doc" || fromName === "docx") {
    return fromName;
  }
  if (type === "application/pdf") return "pdf";
  if (type === "application/msword") return "doc";
  return "docx";
}

export function buildResumeKey(fileName: string, contentType: string) {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const ext = resumeExtension(fileName, contentType);
  return `applications/${year}/${month}/${randomUUID()}.${ext}`;
}

export async function createResumeUploadUrl(input: {
  name: string;
  type: string;
  size: number;
}) {
  if (!input.name || !input.type || !input.size) {
    throw new Error("Invalid file metadata");
  }
  if (!isAllowedResumeType(input.type, input.name)) {
    throw new Error("Resume must be a PDF, DOC or DOCX file");
  }
  if (input.size > MAX_RESUME_BYTES) {
    throw new Error("Resume must be 5 MB or smaller");
  }

  const key = buildResumeKey(input.name, input.type);
  const s3 = getS3Client();
  const url = await getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: getS3Bucket(),
      Key: key,
      ContentType: input.type || "application/octet-stream",
    }),
    { expiresIn: 300 },
  );

  return { url, key };
}

export async function createResumeDownloadUrl(input: {
  key: string;
  fileName: string;
}) {
  const s3 = getS3Client();
  const safeName = input.fileName.replace(/"/g, "");
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: getS3Bucket(),
      Key: input.key,
      ResponseContentDisposition: `attachment; filename="${safeName}"`,
    }),
    { expiresIn: 300 },
  );
}

export async function uploadResumeBuffer(input: {
  key: string;
  body: Buffer;
  contentType: string;
}) {
  const s3 = getS3Client();
  await s3.send(
    new PutObjectCommand({
      Bucket: getS3Bucket(),
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType || "application/octet-stream",
    }),
  );
}
