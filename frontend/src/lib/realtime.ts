import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { API_URL, tokenStore, USE_MOCK } from '@/api/client';

type ReverbEcho = Echo<'reverb'>;

let instance: ReverbEcho | null = null;
let instanceToken: string | null = null;

/**
 * Instance Echo (Reverb) paresseuse et unique.
 * Retourne null en mode mock ou sans jeton ; recréée automatiquement si le jeton change.
 */
export function getEcho(): ReverbEcho | null {
  if (USE_MOCK) return null;
  const token = tokenStore.get();
  if (!token) return null;
  if (instance && instanceToken === token) return instance;
  instance?.disconnect();
  const scheme = import.meta.env.VITE_REVERB_SCHEME as string | undefined;
  const secure = scheme ? scheme === 'https' : window.location.protocol === 'https:';
  instance = new Echo<'reverb'>({
    broadcaster: 'reverb',
    key: (import.meta.env.VITE_REVERB_APP_KEY as string | undefined) ?? 'relais-local-key',
    Pusher,
    wsHost: (import.meta.env.VITE_REVERB_HOST as string | undefined) ?? window.location.hostname,
    wsPort: Number(import.meta.env.VITE_REVERB_PORT ?? (secure ? 443 : window.location.port || 80)),
    wssPort: Number(import.meta.env.VITE_REVERB_WSS_PORT ?? 443),
    forceTLS: secure,
    enabledTransports: ['ws', 'wss'],
    authEndpoint: `${API_URL}/broadcasting/auth`,
    auth: { headers: { Authorization: `Bearer ${token}` } },
  });
  instanceToken = token;
  return instance;
}

export function disconnectEcho(): void {
  instance?.disconnect();
  instance = null;
  instanceToken = null;
}

/**
 * Invalide les queries `['mod', …]` dès qu'une alerte est diffusée sur le canal privé `moderation`.
 * À monter une fois par page de l'espace responsable.
 */
export function useModerationChannel(): void {
  const qc = useQueryClient();
  useEffect(() => {
    const echo = getEcho();
    if (!echo) return;
    const channel = echo.private('moderation');
    channel.listen('.alert.raised', () => qc.invalidateQueries({ queryKey: ['mod'] }));
    return () => { echo.leave('moderation'); };
  }, [qc]);
}
