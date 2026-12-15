"use client";

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { User as SupabaseUser } from '@supabase/supabase-js';

interface UseAuthReturn {
  user: SupabaseUser | null;
  loading: boolean;
  error: string | null;
  signUp: (email: string, password: string, fullName: string) => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
}

export function useAuth(): UseAuthReturn {
  const [user, setUser] = useState<SupabaseUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const {
      data: { subscription },
    } = createClient().auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    const onProfile = async () => {
      const { data } = await createClient().auth.getUser();
      if (data.user) setUser(data.user);
    };
    window.addEventListener("trackmate:profile-updated", onProfile);
    return () => window.removeEventListener("trackmate:profile-updated", onProfile);
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, fullName: string) => {
      setLoading(true);
      setError(null);
      try {
        const { data, error: signUpError } = await createClient().auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName } },
        });
        if (signUpError) throw signUpError;
        return Boolean(data.session);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Sign-up failed';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      setLoading(true);
      setError(null);
      try {
        const { error: signInError } = await createClient().auth.signInWithPassword({ email, password });
        if (signInError) throw signInError;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Sign-in failed';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const signOut = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { error: signOutError } = await createClient().auth.signOut();
      if (signOutError) throw signOutError;
      setUser(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sign-out failed';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const resetPassword = useCallback(
    async (email: string) => {
      setLoading(true);
      setError(null);
      try {
        const { error: resetError } = await createClient().auth.resetPasswordForEmail(
          email,
          { redirectTo: `${window.location.origin}/auth/callback?next=/settings` }
        );
        if (resetError) throw resetError;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Password reset failed';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const updatePassword = useCallback(
    async (newPassword: string) => {
      setLoading(true);
      setError(null);
      try {
        const { error: updateError } = await createClient().auth.updateUser({ password: newPassword });
        if (updateError) throw updateError;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Password update failed';
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  return { user, loading, error, signUp, signIn, signOut, resetPassword, updatePassword };
}
