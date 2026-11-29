import * as React from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface AuthState {
  user: { id: string; email: string | null } | null;
  session: Session | null;
  isDemo: boolean;
  loading: boolean;
  signInWithDemo: () => void;
  signOut: () => Promise<void>;
}

const DEMO_SESSION_KEY = 'fitwise_demo_session';

const AuthContext = React.createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = React.useState<Session | null>(null);
  const [demoUser, setDemoUser] = React.useState<{ id: string; email: string | null } | null>(() => {
    try {
      const raw = localStorage.getItem(DEMO_SESSION_KEY);
      return raw ? (JSON.parse(raw) as { id: string; email: string | null }) : null;
    } catch {
      return null;
    }
  });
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

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (nextSession) {
        localStorage.removeItem(DEMO_SESSION_KEY);
        setDemoUser(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.subscription.unsubscribe();
    };
  }, []);

  const signInWithDemo = React.useCallback(() => {
    const demo = { id: 'demo-local-user', email: 'demo@fitwise.local' };
    try {
      localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demo));
    } catch {
      // Ignore
    }
    setDemoUser(demo);
  }, []);

  const signOut = React.useCallback(async () => {
    localStorage.removeItem(DEMO_SESSION_KEY);
    setDemoUser(null);
    if (supabase) {
      await supabase.auth.signOut();
    }
  }, []);

  const supaUser: User | null = session?.user ?? null;
  const user = supaUser
    ? { id: supaUser.id, email: supaUser.email ?? null }
    : demoUser;

  const value: AuthState = {
    user,
    session,
    isDemo: !supaUser && Boolean(demoUser),
    loading,
    signInWithDemo,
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
