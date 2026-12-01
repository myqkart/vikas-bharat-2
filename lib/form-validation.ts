export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_RE = /^[6-9][0-9]{9}$/;

export function text(value: unknown) {
  return String(value ?? "").trim();
}

export function optionalText(value: unknown) {
  const next = text(value);
  return next || null;
}

export function isValidEmail(value: string) {
  return EMAIL_RE.test(value);
}

export function isValidPhone(value: string) {
  return PHONE_RE.test(value);
}
