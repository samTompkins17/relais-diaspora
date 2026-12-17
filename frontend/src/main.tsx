import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { QueryCache, QueryClient } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import type { PersistedClient, Persister } from '@tanstack/react-query-persist-client';
import { del, get, set } from 'idb-keyval';
import { registerSW } from 'virtual:pwa-register';
import { ApiError } from '@/api/client';
import { AuthProvider } from '@/lib/auth';
import { DraftProvider } from '@/lib/draft';
import App from './App';
import './index.css';

// Cache réseau partagé : les erreurs API déterminent les retries et les lectures hors connexion.
const queryClient = new QueryClient({
  queryCache: new QueryCache({ onSuccess: () => { try { localStorage.setItem('rd_last_sync', new Date().toISOString()); } catch { /* ignoré */ } } }),
  defaultOptions: { queries: { staleTime: 15_000, gcTime: 7 * 86_400_000, networkMode: 'offlineFirst', retry: (n, e) => !(e instanceof ApiError && e.status > 0 && e.status < 500) && n < 2 } },
});
// Persiste les données utiles au suivi pour garder les missions déjà consultées lisibles hors connexion.
const persister: Persister = {
  persistClient: (c: PersistedClient) => set('rd-query-cache', c),
  restoreClient: () => get<PersistedClient>('rd-query-cache'),
  removeClient: () => del('rd-query-cache'),
};
registerSW({ immediate: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: 7 * 86_400_000, dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === 'success' && ['mission', 'missions', 'request', 'messages', 'offers'].includes(String(q.queryKey[0])) } }}>
      <BrowserRouter>
        <AuthProvider><DraftProvider><App /></DraftProvider></AuthProvider>
      </BrowserRouter>
    </PersistQueryClientProvider>
  </StrictMode>,
);
