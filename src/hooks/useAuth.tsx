import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { getSupabaseClient, isSupabaseConfigured } from '../lib/supabase';

interface AuthState {
  token: string | null;
  email: string | null;
  authenticated: boolean;
  hasConfiguredAdmin: boolean;
  usesEnvPasscode: boolean;
  recoveryMode: boolean;
  loading: boolean;
  login: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  claimAdmin: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  changePassword: (newPassword: string) => Promise<void>;
  clearRecoveryMode: () => void;
  refreshStatus: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [hasConfiguredAdmin, setHasConfiguredAdmin] = useState(true);
  const [usesEnvPasscode, setUsesEnvPasscode] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [loading, setLoading] = useState(true);

  const refreshStatus = useCallback(async () => {
    setLoading(true);
    try {
      const supabase = getSupabaseClient();
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (data.session) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', data.session.user.id)
            .single();
          if (profile?.role === 'admin') {
            setToken(data.session.access_token);
            setEmail(data.session.user.email || null);
          } else {
            await supabase.auth.signOut();
            setToken(null);
            setEmail(null);
          }
        }
        setHasConfiguredAdmin(true);
      } else {
        const res = await fetch('/api/auth/status', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const data = await res.json();
          setHasConfiguredAdmin(Boolean(data.hasConfiguredAdmin));
          setUsesEnvPasscode(Boolean(data.usesEnvPasscode));
          if (!data.authenticated && token) {
            setToken(null);
            setEmail(null);
          } else if (data.authenticated) {
            setEmail(data.email || null);
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refreshStatus();
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
        if (event === 'PASSWORD_RECOVERY') {
          setRecoveryMode(true);
        }
        if (event === 'SIGNED_OUT') {
          setToken(null);
          setEmail(null);
        } else if (session?.access_token) {
          setToken(session.access_token);
          setEmail(session.user.email || null);
        }
      });
      return () => sub.subscription.unsubscribe();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const login = useCallback(async (loginEmail: string, password: string, rememberMe = true) => {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: loginEmail, password });
      if (error || !data.session) throw new Error(error?.message || 'Invalid login credentials.');
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', data.session.user.id)
        .single();
      if (profile?.role !== 'admin') {
        await supabase.auth.signOut();
        throw new Error('This account does not have owner admin privileges.');
      }
      if (!rememberMe) {
        try {
          sessionStorage.setItem('elite_ephemeral_admin', '1');
        } catch {
          // ignore
        }
      }
      setToken(data.session.access_token);
      setEmail(data.session.user.email || loginEmail);
      return;
    }

    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: loginEmail, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Login failed.');
    setToken(data.token);
    setEmail(data.email);
    setHasConfiguredAdmin(true);
  }, []);

  const claimAdmin = useCallback(async (claimEmail: string, password: string) => {
    const res = await fetch('/api/auth/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: claimEmail, password }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Unable to claim admin account.');
    setToken(data.token);
    setEmail(data.email);
    setHasConfiguredAdmin(true);
  }, []);

  const logout = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setToken(null);
    setEmail(null);
    setRecoveryMode(false);
  }, []);

  const resetPassword = useCallback(async (targetEmail: string) => {
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo: `${window.location.origin}/admin/login`,
      });
      if (error) throw new Error(error.message);
    }
  }, []);

  const changePassword = useCallback(
    async (newPassword: string) => {
      const supabase = getSupabaseClient();
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.updateUser({ password: newPassword });
        if (error) throw new Error(error.message);
        setRecoveryMode(false);
        return;
      }
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not update password.');
    },
    [token]
  );

  return (
    <AuthContext.Provider
      value={{
        token,
        email,
        authenticated: Boolean(token),
        hasConfiguredAdmin,
        usesEnvPasscode,
        recoveryMode,
        loading,
        login,
        claimAdmin,
        logout,
        resetPassword,
        changePassword,
        clearRecoveryMode: () => setRecoveryMode(false),
        refreshStatus,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
