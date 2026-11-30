import * as React from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface AuthState {
  user: { id: string; email: string | null } | null;
  session: Session | null;
  isDemo: boolean;
  isPasswordRecovery: boolean;
  loading: boolean;
  clearPasswordRecovery: () => void;
  signOut: () => Promise<void>;
}

export const TEST_SESSION_KEY = 'calfit_test_session';
const IS_TEST_MODE = import.meta.env.MODE === 'test';

const AuthContext = React.createContext<AuthState | undefined>(undefined);

function hasRecoveryParam(): boolean {
  if (typeof window === 'undefined') return false;
  const search = new URLSearchParams(window.location.search);
  return search.get('recovery') === '1' || window.location.hash.includes('type=recovery');
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = React.useState<boolean>(() =>
    hasRecoveryParam()
  );
  const [testUser, setTestUser] = React.useState<{ id: string; email: string | null } | null>(
    () => {
      if (!IS_TEST_MODE) return null;
      try {
        const raw = localStorage.getItem(TEST_SESSION_KEY);
        return raw ? (JSON.parse(raw) as { id: string; email: string | null }) : null;
      } catch {
        return null;
      }
    }
  );
  const [loading, setLoading] = React.useState<boolean>(Boolean(supabase));

  React.useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      setLoading(false);
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }
      if (nextSession && IS_TEST_MODE) {
        localStorage.removeItem(TEST_SESSION_KEY);
        setTestUser(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const clearPasswordRecovery = React.useCallback(() => {
    setIsPasswordRecovery(false);
    if (typeof window !== 'undefined' && window.location.search.includes('recovery=')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('recovery');
      window.history.replaceState({}, '', `${url.pathname}${url.search}`);
    }
  }, []);

  const signOut = React.useCallback(async () => {
    if (IS_TEST_MODE) {
      localStorage.removeItem(TEST_SESSION_KEY);
      setTestUser(null);
    }
    setIsPasswordRecovery(false);
    if (supabase) {
      await supabase.auth.signOut();
    }
  }, []);

  const supaUser: User | null = session?.user ?? null;
  const user = supaUser
    ? { id: supaUser.id, email: supaUser.email ?? null }
    : IS_TEST_MODE
      ? testUser
      : null;

  const value: AuthState = {
    user,
    session,
    isDemo: IS_TEST_MODE && !supaUser && Boolean(testUser),
    isPasswordRecovery,
    loading,
    clearPasswordRecovery,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
