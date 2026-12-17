import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Api, TAB_ID, tokenStore } from '@/api/client';
import { disconnectEcho } from '@/lib/realtime';
import type { IntervenantProfile, User } from '@/api/types';

// Ce contexte synchronise la session entre le stockage local, l'API et les caches React Query.
interface AuthCtx {
  user: User | null; loading: boolean;
  signIn: (token: string, user: User) => void; signOut: () => Promise<void>; refresh: () => Promise<void>;
  profile: IntervenantProfile | null; setProfile: (p: IntervenantProfile) => void;
}
const Ctx = createContext<AuthCtx>(null!);
export const useAuth = () => useContext(Ctx);

// TAB_ID partagé avec api/client : même sessionStorage, stable au rechargement.
const USER_KEY = `rd_user_${TAB_ID}`;
const PROFILE_KEY = `rd_profile_${TAB_ID}`;

const read = <X,>(k: string): X | null => { try { return JSON.parse(localStorage.getItem(k) ?? 'null'); } catch { return null; } };

export function AuthProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [user, setUser] = useState<User | null>(() => (tokenStore.get() ? read<User>(USER_KEY) : null));
  const [profile, setProfileState] = useState<IntervenantProfile | null>(() => read<IntervenantProfile>(PROFILE_KEY));
  const [loading, setLoading] = useState(() => !!tokenStore.get() && !read<User>(USER_KEY));

  const signIn = useCallback((token: string, u: User) => {
    qc.clear();
    disconnectEcho();
    localStorage.removeItem(PROFILE_KEY);
    setProfileState(null);
    tokenStore.set(token);
    localStorage.setItem(USER_KEY, JSON.stringify(u));
    setUser(u);
  }, [qc]);
  const clear = useCallback(() => { tokenStore.clear(); disconnectEcho(); localStorage.removeItem(USER_KEY); localStorage.removeItem(PROFILE_KEY); setUser(null); setProfileState(null); qc.clear(); }, [qc]);
  const signOut = useCallback(async () => { try { await Api.logout(); } catch { /* jeton déjà invalide */ } clear(); }, [clear]);
  const setProfile = useCallback((p: IntervenantProfile) => { localStorage.setItem(PROFILE_KEY, JSON.stringify(p)); setProfileState(p); }, []);
  const refresh = useCallback(async () => {
    try {
      const u = await Api.me();
      localStorage.setItem(USER_KEY, JSON.stringify(u)); setUser(u);
      // Le statut du compte ne suffit pas : le profil porte aussi le motif de rejet.
      if (u.role === 'intervenant') {
        try { setProfile(await Api.myIntervenantProfile()); } catch { /* profil pas encore créé ou endpoint indisponible */ }
      }
    } catch (e) { if ((e as { status?: number }).status === 401) clear(); }
  }, [clear, setProfile]);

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
