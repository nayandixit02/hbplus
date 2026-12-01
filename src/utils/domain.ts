import type { DomainValidationResult, UserRole } from '../types/auth';

export const DOMAIN_RESTRICTION_ERROR =
  'Access restricted. Please login using your official domain email.';

export const INVALID_EMAIL_ERROR =
  'A valid verified email address is required to sign in.';

const EMAIL_FORMAT_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Normalizes a domain string by removing any leading '@' and lowercasing.
 */
export function normalizeDomain(domain: string): string {
  return domain.trim().toLowerCase().replace(/^@+/, '');
}

/**
 * Parses an email into normalized local and domain parts, or null if malformed.
 */
export function extractEmailParts(
  email: string
): { local: string; domain: string; normalizedEmail: string } | null {
  const normalizedEmail = email.trim().toLowerCase();
  if (!normalizedEmail || !EMAIL_FORMAT_REGEX.test(normalizedEmail)) {
    return null;
  }

  const parts = normalizedEmail.split('@');
  if (parts.length !== 2) {
    return null;
  }

  const [local, domain] = parts;
  if (!local || !domain || domain.startsWith('.') || domain.endsWith('.')) {
    return null;
  }

  return { local, domain, normalizedEmail };
}

/**
 * Validates that an email belongs exclusively to the configured corporate domain.
 * Prevents subdomain spoofing (e.g. hbplus.fit.evil.com) and suffix spoofing (e.g. not-hbplus.fit).
 */
export function validateEmailDomain(
  email: string | null | undefined,
  allowedDomain = 'hbplus.fit',
  emailVerified = true
): DomainValidationResult {
  if (!email || typeof email !== 'string') {
    return {
      valid: false,
      normalizedEmail: '',
      domain: null,
      errorMessage: INVALID_EMAIL_ERROR,
    };
  }

  const parsed = extractEmailParts(email);
  if (!parsed) {
    return {
      valid: false,
      normalizedEmail: email.trim().toLowerCase(),
      domain: null,
      errorMessage: INVALID_EMAIL_ERROR,
    };
  }

  if (!emailVerified) {
    return {
      valid: false,
      normalizedEmail: parsed.normalizedEmail,
      domain: parsed.domain,
      errorMessage: DOMAIN_RESTRICTION_ERROR,
    };
  }

  const targetDomain = normalizeDomain(allowedDomain);
  if (!targetDomain || parsed.domain !== targetDomain) {
    return {
      valid: false,
      normalizedEmail: parsed.normalizedEmail,
      domain: parsed.domain,
      errorMessage: DOMAIN_RESTRICTION_ERROR,
    };
  }

  return {
    valid: true,
    normalizedEmail: parsed.normalizedEmail,
    domain: parsed.domain,
  };
}

/**
 * Determines the default role for a user based on configured admin allowlist.
 */
export function resolveInitialRole(
  email: string,
  adminEmails: readonly string[] = []
): UserRole {
  const normalized = email.trim().toLowerCase();
  return adminEmails.some((admin) => admin.trim().toLowerCase() === normalized)
    ? 'admin'
    : 'user';
}

/**
 * Derives a readable display name from an email if no full name was returned by OAuth.
 */
export function formatDisplayNameFromEmail(email: string): string {
  const parsed = extractEmailParts(email);
  if (!parsed) return 'HB+ Member';
  return parsed.local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((segment) => segment.charAt(0).toUpperCase() + segment.slice(1))
    .join(' ');
}
