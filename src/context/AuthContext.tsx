import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export type MitraJenis = 'kelompok_tani' | 'peternak' | 'admin';

export interface MitraProfile {
  id: string;
  user_id: string | null;
  jenis: MitraJenis;
  nama: string;
  email: string | null;
  hp: string;
  kabupaten: string;
  kecamatan: string;
  desa: string | null;
  status_verifikasi: 'menunggu' | 'terverifikasi' | 'ditolak';
  kapasitas: string | null;
  catatan: string | null;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  mitra: MitraProfile | null;
  loading: boolean;
  refreshMitra: (user?: User | null) => Promise<MitraProfile | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function getDashboardPathForRole(jenis: MitraJenis): string {
  if (jenis === 'kelompok_tani') return '/tani';
  if (jenis === 'peternak') return '/peternak';
  return '/admin';
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [session, setSession] = useState<Session | null>(null);
  const [mitra, setMitra] = useState<MitraProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const loadMitraForUser = useCallback(async (user: User | null) => {
    if (!user) {
      setMitra(null);
      return null;
    }

    const { data: existing } = await supabase
      .from('mitra')
      .select('id, user_id, jenis, nama, email, hp, kabupaten, kecamatan, desa, status_verifikasi, kapasitas, catatan')
      .or(`user_id.eq.${user.id},id.eq.${user.id}`)
      .limit(1)
      .maybeSingle();

    if (existing) {
      const profile = existing as MitraProfile;
      setMitra(profile);
      return profile;
    }

    await supabase.rpc('link_mitra_on_login');

    const { data: linked } = await supabase
      .from('mitra')
      .select('id, user_id, jenis, nama, email, hp, kabupaten, kecamatan, desa, status_verifikasi, kapasitas, catatan')
      .or(`user_id.eq.${user.id},id.eq.${user.id}`)
      .limit(1)
      .maybeSingle();

    const profile = (linked as MitraProfile | null) ?? null;
    setMitra(profile);
    return profile;
  }, []);

  useEffect(() => {
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      await loadMitraForUser(data.session?.user ?? null);
      if (active) setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      loadMitraForUser(nextSession?.user ?? null).finally(() => {
        if (active) setLoading(false);
      });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [loadMitraForUser]);

  const refreshMitra = useCallback(async (user?: User | null) => {
    return loadMitraForUser(user === undefined ? session?.user ?? null : user);
  }, [loadMitraForUser, session?.user]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setMitra(null);
    setSession(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        mitra,
        loading,
        refreshMitra,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus dipakai di dalam AuthProvider.');
  }
  return ctx;
}
