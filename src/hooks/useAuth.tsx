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
        const [{ data: setupComplete, error: setupError }, { data: sessionData }] = await Promise.all([
          supabase.rpc('admin_setup_complete'),
          supabase.auth.getSession(),
        ]);
        setHasConfiguredAdmin(setupError ? true : Boolean(setupComplete));
        if (sessionData.session) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('role')
            .eq('id', sessionData.session.user.id)
            .maybeSingle();
          let isAdmin = profile?.role === 'admin';
          if (!isAdmin && !setupError && !setupComplete) {
            const { data: claimed, error: claimError } = await supabase.rpc('claim_initial_admin');
            isAdmin = !claimError && claimed === true;
          }
          if (isAdmin) {
            setToken(sessionData.session.access_token);
            setEmail(sessionData.session.user.email || null);
            setHasConfiguredAdmin(true);
          } else {
            await supabase.auth.signOut();
            setToken(null);
            setEmail(null);
          }
        }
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
        if (event === 'PASSWORD_RECOVERY' && session?.access_token) {
          setRecoveryMode(true);
          setToken(session.access_token);
          setEmail(session.user.email || null);
        }
        if (event === 'SIGNED_OUT') {
          setToken(null);
          setEmail(null);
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
        .maybeSingle();

      if (profile?.role !== 'admin') {
        const { data: claimed, error: claimError } = await supabase.rpc('claim_initial_admin');
        if (claimError || claimed !== true) {
          await supabase.auth.signOut();
          throw new Error(claimError?.message || 'This account does not have owner admin privileges.');
        }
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
      setHasConfiguredAdmin(true);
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
    const supabase = getSupabaseClient();
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: claimEmail.trim(),
        password,
        options: { emailRedirectTo: `${window.location.origin}/admin/login` },
      });
      let session = data.session;
      let accountEmail = data.user?.email || claimEmail;
      if (error && /already registered|already exists/i.test(error.message)) {
        const { data: loginData, error: loginError } = await supabase.auth.signInWithPassword({
          email: claimEmail.trim(),
          password,
        });
        if (loginError || !loginData.session) throw new Error(loginError?.message || error.message);
        session = loginData.session;
        accountEmail = loginData.user.email || claimEmail;
      } else if (error) {
        throw new Error(error.message);
      }
      if (!session) {
        throw new Error('Check your email and confirm the account. Then return here and submit the same owner email and password to complete setup.');
      }
      const { data: claimed, error: claimError } = await supabase.rpc('claim_initial_admin');
      if (claimError || claimed !== true) {
        await supabase.auth.signOut();
        throw new Error(claimError?.message || 'This email is not authorized to initialize the showroom admin.');
      }
      setToken(session.access_token);
      setEmail(accountEmail);
      setHasConfiguredAdmin(true);
      return;
    }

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
    if (isSupabaseConfigured && supabase) await supabase.auth.signOut();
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

  const changePassword = useCallback(async (newPassword: string) => {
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
  }, [token]);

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
