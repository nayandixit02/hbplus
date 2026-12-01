import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { env } from '../config/env';
import {
  AuthCancelledError,
  completeSupabaseOAuthUrl,
  DomainAccessError,
  fetchTeamDirectory,
  restoreSavedSession,
  signInWithSandboxAccount,
  signInWithSupabaseGoogle,
  signOutCurrentSession,
  updateTeamMemberRole,
  validateAndSyncSupabaseUser,
} from '../services/authService';
import { supabase } from '../services/supabase';
import type {
  AuthState,
  SandboxAccountInput,
  UserProfile,
  UserRole,
} from '../types/auth';

interface AuthContextValue extends AuthState {
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signInWithSandbox: (input: SandboxAccountInput) => Promise<boolean>;
  completeOAuthCallback: (url: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  clearError: () => void;
  setAuthError: (message: string) => void;
  loadTeamDirectory: () => Promise<UserProfile[]>;
  updateMemberRole: (
    targetUserId: string,
    nextRole: UserRole
  ) => Promise<UserProfile[]>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isHydrating, setIsHydrating] = useState(true);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const mode = env.isSupabaseConfigured ? 'supabase' : 'sandbox';

  useEffect(() => {
    let active = true;

    async function hydrate() {
      try {
        const restored = await restoreSavedSession();
        if (active) {
          setUser(restored);
        }
      } catch (err) {
        if (active) {
          setUser(null);
          if (err instanceof DomainAccessError) {
            setError(err.message);
          }
        }
      } finally {
        if (active) {
          setIsHydrating(false);
        }
      }
    }

    hydrate();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const { data: subscription } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (!active) return;

        if (event === 'SIGNED_OUT' || !session?.user) {
          setUser(null);
          return;
        }

        if (
          event === 'SIGNED_IN' ||
          event === 'TOKEN_REFRESHED' ||
          event === 'USER_UPDATED'
        ) {
          try {
            const synced = await validateAndSyncSupabaseUser(session.user);
            if (active) {
              setUser(synced);
              setError(null);
            }
          } catch (err) {
            if (active) {
              setUser(null);
              setError(
                err instanceof Error
                  ? err.message
                  : 'Unable to verify your domain email.'
              );
            }
          }
        }
      }
    );

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    setIsAuthenticating(true);
    try {
      const profile = await signInWithSupabaseGoogle();
      if (profile) {
        setUser(profile);
      }
    } catch (err) {
      if (err instanceof AuthCancelledError) {
        // User dismissed the browser modal; keep UI calm without error banner.
        return;
      }
      setUser(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Authentication failed. Please try again.'
      );
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const signInWithSandbox = useCallback(
    async (input: SandboxAccountInput): Promise<boolean> => {
      setError(null);
      setIsAuthenticating(true);
      try {
        const profile = await signInWithSandboxAccount(input);
        setUser(profile);
        return true;
      } catch (err) {
        setUser(null);
        setError(
          err instanceof Error
            ? err.message
            : 'Authentication failed. Please try again.'
        );
        return false;
      } finally {
        setIsAuthenticating(false);
      }
    },
    []
  );

  const completeOAuthCallback = useCallback(
    async (url: string): Promise<boolean> => {
      setError(null);
      setIsAuthenticating(true);
      try {
        const profile = await completeSupabaseOAuthUrl(url);
        setUser(profile);
        return true;
      } catch (err) {
        setUser(null);
        setError(
          err instanceof Error
            ? err.message
            : 'Unable to complete Google authentication.'
        );
        return false;
      } finally {
        setIsAuthenticating(false);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    setIsAuthenticating(true);
    try {
      await signOutCurrentSession();
      setUser(null);
      setError(null);
    } finally {
      setIsAuthenticating(false);
    }
  }, []);

  const clearError = useCallback(() => setError(null), []);
  const setAuthError = useCallback((message: string) => setError(message), []);

  const loadTeamDirectory = useCallback(async (): Promise<UserProfile[]> => {
    if (!user) {
      throw new Error('Authentication required.');
    }
    return fetchTeamDirectory(user);
  }, [user]);

  const updateMemberRole = useCallback(
    async (targetUserId: string, nextRole: UserRole): Promise<UserProfile[]> => {
      if (!user) {
        throw new Error('Authentication required.');
      }
      const updated = await updateTeamMemberRole(user, targetUserId, nextRole);
      const updatedSelf = updated.find((item) => item.id === user.id);
      if (updatedSelf) {
        setUser(updatedSelf);
      }
      return updated;
    },
    [user]
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      isHydrating,
      isAuthenticating,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'admin',
      mode,
      user,
      error,
      allowedDomain: env.allowedDomain,
      signInWithGoogle,
      signInWithSandbox,
      completeOAuthCallback,
      signOut,
      clearError,
      setAuthError,
      loadTeamDirectory,
      updateMemberRole,
    }),
    [
      isHydrating,
      isAuthenticating,
      user,
      mode,
      error,
      signInWithGoogle,
      signInWithSandbox,
      completeOAuthCallback,
      signOut,
      clearError,
      setAuthError,
      loadTeamDirectory,
      updateMemberRole,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside an AuthProvider.');
  }
  return context;
}
