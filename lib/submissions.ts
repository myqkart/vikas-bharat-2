import type { SubmissionStatus } from "@prisma/client";

export const SUBMISSION_STATUSES = [
  "new",
  "reviewing",
  "contacted",
  "shortlisted",
  "rejected",
  "hired",
  "closed",
] as const satisfies readonly SubmissionStatus[];

export function isSubmissionStatus(value: string): value is SubmissionStatus {
  return (SUBMISSION_STATUSES as readonly string[]).includes(value);
}

export function parseLimit(value: string | null, fallback = 50) {
  const n = Number(value ?? fallback);
  if (!Number.isFinite(n) || n < 1) return fallback;
  return Math.min(Math.floor(n), 200);
}
