export type UserRole = 'admin' | 'user';

export type AuthMode = 'supabase' | 'sandbox';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: UserRole;
  domain: string;
  authProvider: 'google' | 'sandbox';
  lastLoginAt: string;
  createdAt: string;
}

export interface DomainValidationResult {
  valid: boolean;
  normalizedEmail: string;
  domain: string | null;
  errorMessage?: string;
}

export interface SandboxAccountInput {
  email: string;
  fullName?: string;
  roleOverride?: UserRole;
}

export interface AuthState {
  isHydrating: boolean;
  isAuthenticating: boolean;
  isAuthenticated: boolean;
  mode: AuthMode;
  user: UserProfile | null;
  error: string | null;
  allowedDomain: string;
}
