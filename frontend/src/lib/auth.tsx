import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Api, tokenStore } from '@/api/client';
import type { IntervenantProfile, User } from '@/api/types';

interface AuthCtx {
  user: User | null; loading: boolean;
  signIn: (token: string, user: User) => void; signOut: () => Promise<void>; refresh: () => Promise<void>;
  profile: IntervenantProfile | null; setProfile: (p: IntervenantProfile) => void;
}
const Ctx = createContext<AuthCtx>(null!);
export const useAuth = () => useContext(Ctx);
const USER_KEY = 'rd_user', PROFILE_KEY = 'rd_profile';
const read = <X,>(k: string): X | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(() => (tokenStore.get() ? read<User>(USER_KEY) : null));
  const [profile, setProfileState] = useState<IntervenantProfile | null>(() => read<IntervenantProfile>(PROFILE_KEY));
  const [loading, setLoading] = useState(() => !!tokenStore.get() && !read<User>(USER_KEY));

  const signIn = useCallback((token: string, u: User) => { tokenStore.set(token); localStorage.setItem(USER_KEY, JSON.stringify(u)); setUser(u); }, []);
  const clear = useCallback(() => { tokenStore.clear(); localStorage.removeItem(USER_KEY); localStorage.removeItem(PROFILE_KEY); setUser(null); setProfileState(null); qc.clear(); }, [qc]);
  const signOut = useCallback(async () => { try { await Api.logout(); } catch { /* jeton déjà invalide */ } clear(); }, [clear]);
  const refresh = useCallback(async () => {
    try { const u = await Api.me(); localStorage.setItem(USER_KEY, JSON.stringify(u)); setUser(u); }
    catch (e) { if ((e as { status?: number }).status === 401) clear(); }
  }, [clear]);
  const setProfile = useCallback((p: IntervenantProfile) => { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); setProfileState(p); }, []);

  useEffect(() => { if (tokenStore.get()) refresh().finally(() => setLoading(false)); else setLoading(false); }, [refresh]);
  useEffect(() => { const h = () => clear(); window.addEventListener('rd:unauthorized', h); return () => window.removeEventListener('rd:unauthorized', h); }, [clear]);

  const value = useMemo(() => ({ user, loading, signIn, signOut, refresh, profile, setProfile }), [user, loading, signIn, signOut, refresh, profile, setProfile]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const homePath = (u: User) => {
  switch (u.role) {
    case 'client': return '/accueil';
    case 'intervenant': return u.status === 'actif' ? '/i/demandes' : '/i/compte';
    case 'responsable': return '/r/accueil';
    case 'administrateur': return '/a/accueil';
  }
};
