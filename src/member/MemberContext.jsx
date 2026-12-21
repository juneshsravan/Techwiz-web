import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

const MemberContext = createContext(null);

export function MemberProvider({ children }) {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null);
      setDetails(null);
      return;
    }

    const [profileRes, detailsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).single(),
      supabase.from('member_details').select('*').eq('id', userId).maybeSingle(),
    ]);

    if (profileRes.error) console.error('Profile load failed:', profileRes.error.message);
    if (detailsRes.error) console.error('Details load failed:', detailsRes.error.message);

    setProfile(profileRes.data ?? null);
    setDetails(detailsRes.data ?? null);
  }, []);

  useEffect(() => {
    // INITIAL_SESSION fires immediately on subscribe, so this handles first load too.
    const { data: sub } = supabase.auth.onAuthStateChange((event, newSession) => {
      setSession(newSession);
      if (event === 'TOKEN_REFRESHED') return;

      // Run Supabase calls outside the auth callback (avoids a known supabase-js deadlock)
      setTimeout(async () => {
        await loadProfile(newSession?.user?.id);
        setLoading(false);
      }, 0);
    });

    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  const isAdmin = profile?.role === 'admin';
  const isApproved = profile?.membership_status === 'approved' || isAdmin;

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    details,
    loading,
    isAdmin,
    isApproved,
    refreshProfile: () => loadProfile(session?.user?.id),
  };

  return <MemberContext.Provider value={value}>{children}</MemberContext.Provider>;
}

export function useMember() {
  const ctx = useContext(MemberContext);
  if (!ctx) throw new Error('useMember must be used inside <MemberProvider>');
  return ctx;
}
