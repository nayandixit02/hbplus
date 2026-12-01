import { Platform } from 'react-native';
import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { env } from '../config/env';
import type { SandboxAccountInput, UserProfile, UserRole } from '../types/auth';
import {
  DOMAIN_RESTRICTION_ERROR,
  formatDisplayNameFromEmail,
  resolveInitialRole,
  validateEmailDomain,
} from '../utils/domain';
import { secureStorage } from './storage';
import { supabase } from './supabase';

WebBrowser.maybeCompleteAuthSession();

const SANDBOX_SESSION_KEY = 'hbplus_sandbox_session_v1';
const SANDBOX_DIRECTORY_KEY = 'hbplus_sandbox_directory_v1';

export class DomainAccessError extends Error {
  constructor(message = DOMAIN_RESTRICTION_ERROR) {
    super(message);
    this.name = 'DomainAccessError';
  }
}

export class AuthCancelledError extends Error {
  constructor(message = 'Google sign-in was cancelled.') {
    super(message);
    this.name = 'AuthCancelledError';
  }
}

interface ProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  domain: string;
  last_login_at: string;
  created_at: string;
}

const DEFAULT_SANDBOX_DIRECTORY: UserProfile[] = [
  {
    id: 'usr-hb-admin-01',
    email: 'admin@hbplus.fit',
    fullName: 'Aarav Mehta',
    avatarUrl: null,
    role: 'admin',
    domain: env.allowedDomain,
    authProvider: 'sandbox',
    lastLoginAt: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 45).toISOString(),
  },
  {
    id: 'usr-hb-member-02',
    email: 'priya.sharma@hbplus.fit',
    fullName: 'Priya Sharma',
    avatarUrl: null,
    role: 'user',
    domain: env.allowedDomain,
    authProvider: 'sandbox',
    lastLoginAt: new Date(Date.now() - 1000 * 60 * 95).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 20).toISOString(),
  },
  {
    id: 'usr-hb-member-03',
    email: 'rohan.kapoor@hbplus.fit',
    fullName: 'Rohan Kapoor',
    avatarUrl: null,
    role: 'user',
    domain: env.allowedDomain,
    authProvider: 'sandbox',
    lastLoginAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 11).toISOString(),
  },
];

function extractUrlParams(url: string): Record<string, string> {
  const result: Record<string, string> = {};
  const queryIndex = url.indexOf('?');
  const hashIndex = url.indexOf('#');

  const querySegment =
    queryIndex >= 0
      ? url.slice(queryIndex + 1, hashIndex > queryIndex ? hashIndex : undefined)
      : '';
  const hashSegment = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';

  for (const segment of [querySegment, hashSegment]) {
    if (!segment) continue;
    const params = new URLSearchParams(segment);
    params.forEach((value, key) => {
      result[key] = value;
    });
  }

  return result;
}

function getOAuthRedirectUri(): string {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return `${window.location.origin}/auth/callback`;
  }

  return AuthSession.makeRedirectUri({
    scheme: 'hbplus',
    path: 'auth/callback',
  });
}

function mapProfileRow(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name || formatDisplayNameFromEmail(row.email),
    avatarUrl: row.avatar_url,
    role: row.role === 'admin' ? 'admin' : 'user',
    domain: row.domain,
    authProvider: 'google',
    lastLoginAt: row.last_login_at,
    createdAt: row.created_at,
  };
}

/**
 * Validates the authenticated Supabase user's email domain, revokes unauthorized
 * sessions immediately, and syncs allowed users into the `profiles` table.
 */
export async function validateAndSyncSupabaseUser(
  supabaseUser: SupabaseUser
): Promise<UserProfile> {
  const emailVerified = supabaseUser.user_metadata?.email_verified !== false;
  const validation = validateEmailDomain(
    supabaseUser.email,
    env.allowedDomain,
    emailVerified
  );

  if (!validation.valid || !validation.domain) {
    if (supabase) {
      await supabase.auth.signOut({ scope: 'local' });
    }
    throw new DomainAccessError(
      validation.errorMessage ?? DOMAIN_RESTRICTION_ERROR
    );
  }

  const nowIso = new Date().toISOString();
  const fullName =
    (supabaseUser.user_metadata?.full_name as string | undefined) ||
    (supabaseUser.user_metadata?.name as string | undefined) ||
    formatDisplayNameFromEmail(validation.normalizedEmail);
  const avatarUrl =
    (supabaseUser.user_metadata?.avatar_url as string | undefined) ||
    (supabaseUser.user_metadata?.picture as string | undefined) ||
    null;

  const fallbackRole = resolveInitialRole(
    validation.normalizedEmail,
    env.adminEmails
  );

  if (supabase) {
    try {
      const { data: existing } = await supabase
        .from('profiles')
        .select('id, email, full_name, avatar_url, role, domain, last_login_at, created_at')
        .eq('id', supabaseUser.id)
        .maybeSingle<ProfileRow>();

      const roleToPersist: UserRole = existing?.role ?? fallbackRole;

      const { data: upserted, error: upsertError } = await supabase
        .from('profiles')
        .upsert(
          {
            id: supabaseUser.id,
            email: validation.normalizedEmail,
            full_name: fullName,
            avatar_url: avatarUrl,
            role: roleToPersist,
            domain: validation.domain,
            last_login_at: nowIso,
          },
          { onConflict: 'id' }
        )
        .select('id, email, full_name, avatar_url, role, domain, last_login_at, created_at')
        .single<ProfileRow>();

      if (!upsertError && upserted) {
        return mapProfileRow(upserted);
      }
    } catch {
      // If profiles table is not provisioned yet, fall back to verified OAuth claims.
    }
  }

  return {
    id: supabaseUser.id,
    email: validation.normalizedEmail,
    fullName,
    avatarUrl,
    role: fallbackRole,
    domain: validation.domain,
    authProvider: 'google',
    lastLoginAt: nowIso,
    createdAt: supabaseUser.created_at ?? nowIso,
  };
}

/**
 * Completes an OAuth redirect URL (PKCE code or token fragment) and enforces domain validation.
 */
export async function completeSupabaseOAuthUrl(
  url: string
): Promise<UserProfile> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const params = extractUrlParams(url);

  if (params.error) {
    const description = decodeURIComponent(
      params.error_description || params.error
    );
    if (
      description.toLowerCase().includes('restricted') ||
      description.toLowerCase().includes('domain') ||
      description.toLowerCase().includes('saving new user')
    ) {
      throw new DomainAccessError(DOMAIN_RESTRICTION_ERROR);
    }
    throw new Error(description);
  }

  if (params.code) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(
      params.code
    );
    if (error) {
      if (error.message.toLowerCase().includes('restricted')) {
        throw new DomainAccessError(DOMAIN_RESTRICTION_ERROR);
      }
      throw error;
    }
    if (!data.user) {
      throw new Error('Unable to retrieve user profile from Google OAuth.');
    }
    return validateAndSyncSupabaseUser(data.user);
  }

  if (params.access_token && params.refresh_token) {
    const { data, error } = await supabase.auth.setSession({
      access_token: params.access_token,
      refresh_token: params.refresh_token,
    });
    if (error) throw error;
    if (!data.user) {
      throw new Error('Unable to retrieve user session from Google OAuth.');
    }
    return validateAndSyncSupabaseUser(data.user);
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data.session?.user) {
    throw new Error('No active session returned after Google authentication.');
  }

  return validateAndSyncSupabaseUser(data.session.user);
}

/**
 * Initiates live Google OAuth 2.0 via Supabase on Web and Mobile (AuthSession).
 */
export async function signInWithSupabaseGoogle(): Promise<UserProfile | null> {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }

  const redirectTo = getOAuthRedirectUri();

  if (Platform.OS === 'web') {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: {
          hd: env.allowedDomain,
          prompt: 'select_account',
        },
      },
    });
    if (error) throw error;
    // Browser redirects to Google; session completes in /auth/callback.
    return null;
  }

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: {
        hd: env.allowedDomain,
        prompt: 'select_account',
      },
    },
  });

  if (error) throw error;
  if (!data?.url) {
    throw new Error('Failed to generate Google OAuth authorization URL.');
  }

  const authResult = await WebBrowser.openAuthSessionAsync(
    data.url,
    redirectTo
  );

  if (authResult.type !== 'success' || !authResult.url) {
    throw new AuthCancelledError();
  }

  return completeSupabaseOAuthUrl(authResult.url);
}

async function loadSandboxDirectory(): Promise<UserProfile[]> {
  const raw = await secureStorage.getItem(SANDBOX_DIRECTORY_KEY);
  if (!raw) {
    await secureStorage.setItem(
      SANDBOX_DIRECTORY_KEY,
      JSON.stringify(DEFAULT_SANDBOX_DIRECTORY)
    );
    return DEFAULT_SANDBOX_DIRECTORY;
  }

  try {
    const parsed = JSON.parse(raw) as UserProfile[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : DEFAULT_SANDBOX_DIRECTORY;
  } catch {
    return DEFAULT_SANDBOX_DIRECTORY;
  }
}

export async function signInWithSandboxAccount(
  input: SandboxAccountInput
): Promise<UserProfile> {
  // Simulate realistic OAuth round-trip latency for loading-state verification
  await new Promise((resolve) => setTimeout(resolve, 650));

  const validation = validateEmailDomain(input.email, env.allowedDomain, true);
  if (!validation.valid || !validation.domain) {
    await secureStorage.removeItem(SANDBOX_SESSION_KEY);
    throw new DomainAccessError(
      validation.errorMessage ?? DOMAIN_RESTRICTION_ERROR
    );
  }

  const directory = await loadSandboxDirectory();
  const existing = directory.find(
    (entry) => entry.email.toLowerCase() === validation.normalizedEmail
  );

  const nowIso = new Date().toISOString();
  const profile: UserProfile = existing
    ? {
        ...existing,
        fullName: input.fullName?.trim() || existing.fullName,
        role: input.roleOverride ?? existing.role,
        lastLoginAt: nowIso,
      }
    : {
        id: `usr-${Date.now().toString(36)}`,
        email: validation.normalizedEmail,
        fullName:
          input.fullName?.trim() ||
          formatDisplayNameFromEmail(validation.normalizedEmail),
        avatarUrl: null,
        role:
          input.roleOverride ??
          resolveInitialRole(validation.normalizedEmail, env.adminEmails),
        domain: validation.domain,
        authProvider: 'sandbox',
        lastLoginAt: nowIso,
        createdAt: nowIso,
      };

  const nextDirectory = existing
    ? directory.map((item) => (item.id === existing.id ? profile : item))
    : [profile, ...directory];

  await secureStorage.setItem(
    SANDBOX_DIRECTORY_KEY,
    JSON.stringify(nextDirectory)
  );
  await secureStorage.setItem(SANDBOX_SESSION_KEY, JSON.stringify(profile));

  return profile;
}

export async function restoreSavedSession(): Promise<UserProfile | null> {
  if (supabase) {
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      return null;
    }

    try {
      return await validateAndSyncSupabaseUser(data.session.user);
    } catch {
      return null;
    }
  }

  const raw = await secureStorage.getItem(SANDBOX_SESSION_KEY);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as UserProfile;
    const validation = validateEmailDomain(parsed.email, env.allowedDomain, true);
    if (!validation.valid) {
      await secureStorage.removeItem(SANDBOX_SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    await secureStorage.removeItem(SANDBOX_SESSION_KEY);
    return null;
  }
}

export async function signOutCurrentSession(): Promise<void> {
  if (supabase) {
    await supabase.auth.signOut({ scope: 'local' });
  }
  await secureStorage.removeItem(SANDBOX_SESSION_KEY);
}

export async function fetchTeamDirectory(
  currentUser: UserProfile
): Promise<UserProfile[]> {
  if (currentUser.role !== 'admin') {
    throw new Error('Administrator privileges are required to view the team directory.');
  }

  if (supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, email, full_name, avatar_url, role, domain, last_login_at, created_at')
      .order('last_login_at', { ascending: false })
      .returns<ProfileRow[]>();

    if (!error && data) {
      return data.map(mapProfileRow);
    }
    return [currentUser];
  }

  return loadSandboxDirectory();
}

export async function updateTeamMemberRole(
  currentUser: UserProfile,
  targetUserId: string,
  nextRole: UserRole
): Promise<UserProfile[]> {
  if (currentUser.role !== 'admin') {
    throw new Error('Administrator privileges are required to update roles.');
  }

  if (supabase) {
    const { error } = await supabase
      .from('profiles')
      .update({ role: nextRole })
      .eq('id', targetUserId);

    if (error) throw error;
    return fetchTeamDirectory(currentUser);
  }

  const directory = await loadSandboxDirectory();
  const updated = directory.map((member) =>
    member.id === targetUserId ? { ...member, role: nextRole } : member
  );
  await secureStorage.setItem(SANDBOX_DIRECTORY_KEY, JSON.stringify(updated));

  if (currentUser.id === targetUserId) {
    const updatedSelf = updated.find((m) => m.id === targetUserId);
    if (updatedSelf) {
      await secureStorage.setItem(
        SANDBOX_SESSION_KEY,
        JSON.stringify(updatedSelf)
      );
    }
  }

  return updated;
}
