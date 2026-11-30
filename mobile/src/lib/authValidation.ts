import type { StringKey } from '../i18n/strings';

const EMAIL_RE = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9-]+(?:\.[a-zA-Z0-9-]+)+$/;

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function validateName(value: string): StringKey | null {
  const trimmed = value.trim();
  if (!trimmed) return 'nameRequired';
  if (trimmed.length < 2) return 'nameTooShort';
  if (trimmed.length > 80) return 'nameTooLong';
  return null;
}

export function validateEmail(value: string): StringKey | null {
  const normalized = normalizeEmail(value);
  if (!normalized) return 'emailRequired';
  if (normalized.length > 254 || !EMAIL_RE.test(normalized)) return 'invalidEmail';
  return null;
}

export function validatePasswordLogin(value: string): StringKey | null {
  if (!value) return 'passwordRequired';
  if (!value.trim()) return 'passwordWhitespaceOnly';
  return null;
}

export function passwordChecks(value: string) {
  const hasLen = value.length >= 8;
  const hasLetter = /\p{L}/u.test(value);
  const hasNumber = /\d/.test(value);
  return { hasLen, hasLetter, hasNumber };
}

export function validatePasswordStrong(value: string): StringKey | null {
  if (!value) return 'passwordRequired';
  if (!value.trim()) return 'passwordWhitespaceOnly';
  if (value.length < 8) return 'resetShort';
  if (value.length > 128) return 'passwordTooLong';
  const { hasLetter, hasNumber } = passwordChecks(value);
  if (!hasLetter || !hasNumber) return 'passwordWeak';
  return null;
}

export function validateConfirmPassword(password: string, confirm: string): StringKey | null {
  if (!confirm) return 'confirmPasswordRequired';
  if (password !== confirm) return 'passwordMismatch';
  return null;
}
