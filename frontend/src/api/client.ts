import type * as T from './types';
import { mockRequest } from './mock';

// Point d'entrée API unique : bascule entre le serveur simulé et Laravel selon l'environnement.
export const API_URL: string = import.meta.env.VITE_API_URL ?? '/api/v1';
export const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';

// Génère un identifiant unique par onglet pour supporter plusieurs sessions simultanées.
// Persisté dans sessionStorage : un rechargement de page conserve la même clé de token.
export const TAB_ID = (() => {
  try {
    let id = sessionStorage.getItem('rd_tab_id');
    if (!id) { id = Math.random().toString(36).substring(2, 15); sessionStorage.setItem('rd_tab_id', id); }
    return id;
  } catch { return Math.random().toString(36).substring(2, 15); }
})();
const TOKEN_KEY = `rd_token_${TAB_ID}`;
const BASE_TOKEN_KEY = 'rd_token'; // Pour compatibilité avec les sessions existantes

export const tokenStore = {
  get: () => {
    try {
      const tabToken = localStorage.getItem(TOKEN_KEY);
      if (tabToken) return tabToken;
      // Migration unique : adopter le token global hérité, puis le supprimer
      // pour qu'aucun autre onglet ne le lise ensuite.
      const legacy = localStorage.getItem(BASE_TOKEN_KEY);
      if (legacy) {
        localStorage.setItem(TOKEN_KEY, legacy);
        localStorage.removeItem(BASE_TOKEN_KEY);
        return legacy;
      }
      return null;
    } catch { return null; }
  },
  set: (t: string) => {
    try {
      localStorage.setItem(TOKEN_KEY, t);
      localStorage.removeItem(BASE_TOKEN_KEY);
    } catch { /* stockage indisponible */ }
  },
  clear: () => {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(BASE_TOKEN_KEY);
    } catch { /* stockage indisponible */ }
  },
};

export class ApiError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string[]>) { super(message); }
  /** Premier message de validation, sinon le message général. */
  get friendly() { const e = this.errors && Object.values(this.errors)[0]; return e?.[0] ?? this.message; }
}

export interface ReqOpts { body?: unknown; query?: Record<string, string | number | undefined>; headers?: Record<string, string>; form?: FormData }

type UserPayload = {
  id: number;
  role: T.UserRole;
  pseudonym?: string;
  pseudonyme?: string;
  status?: T.UserStatus;
  statut?: T.UserStatus;
  consent_at?: string | null;
  consentement_at?: string | null;
  email?: string;
  phone?: string;
  telephone?: string;
};

function isEnvelope<T>(value: T | { data: T }): value is { data: T } {
  return typeof value === 'object' && value !== null && 'data' in value;
}

export function normalizeUser(value: UserPayload | { data: UserPayload }): T.User {
  const raw = isEnvelope(value) ? value.data : value;
  const pseudonym = raw.pseudonym ?? raw.pseudonyme;
  const status = raw.status ?? raw.statut;
  if (!pseudonym || !status) throw new ApiError(502, 'Réponse utilisateur invalide.');
  return {
    id: raw.id,
    role: raw.role,
    pseudonym,
    status,
    consent_at: raw.consent_at ?? raw.consentement_at,
    email: raw.email,
    phone: raw.phone ?? raw.telephone,
  };
}

function normalizeAuthResponse(value: { user: UserPayload; token: string; token_type: string }): T.AuthResponse {
  return { ...value, user: normalizeUser(value.user) };
}

export async function api<R = unknown>(method: string, path: string, opts: ReqOpts = {}): Promise<R> {
  if (USE_MOCK) return mockRequest(method, path, opts) as Promise<R>;
  const qs = opts.query ? '?' + new URLSearchParams(Object.entries(opts.query).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])) : '';
  const headers: Record<string, string> = { Accept: 'application/json', ...opts.headers };
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.body !== undefined) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(opts.body); }
  let res: Response;
  try { res = await fetch(API_URL + path + qs, { method, headers, body }) }
  catch { throw new ApiError(0, 'Réseau indisponible. Vérifiez votre connexion.'); }
  if (res.status === 204) return undefined as R;
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Une session expirée doit aussi être propagée au contexte d'authentification.
    if (res.status === 401 && token) { tokenStore.clear(); window.dispatchEvent(new Event('rd:unauthorized')); }
    throw new ApiError(res.status, json.message ?? 'Une erreur est survenue.', json.errors);
  }
  return json as R;
}

/** Récupère un fichier privé (le jeton est requis) sous forme d'URL locale. */
export async function fetchFileUrl(id: number): Promise<string> {
  if (USE_MOCK) return 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200"><rect width="300" height="200" fill="#e2e8f0"/><text x="150" y="105" text-anchor="middle" fill="#5a6578" font-family="sans-serif" font-size="16">Pièce fictive #' + id + '</text></svg>');
  const token = tokenStore.get();
  const res = await fetch(`${API_URL}/files/${id}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new ApiError(res.status, 'Fichier indisponible.');
  return URL.createObjectURL(await res.blob());
}

export const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

// Fonctions typées par endpoint : les pages n'ont pas à construire les chemins HTTP.
export const Api = {
  register: async (b: { pseudonym: string; email: string; phone: string; password: string; role: 'client' | 'intervenant'; consent: boolean }) => normalizeAuthResponse(await api<{ user: UserPayload; token: string; token_type: string }>('POST', '/auth/register', { body: b })),
  login: (b: { email: string; password: string }) => api<T.OtpChallenge>('POST', '/auth/login', { body: b }),
  resendLoginOtp: (challenge_id: string) => api<T.OtpChallenge>('POST', '/auth/resend-otp', { body: { challenge_id } }),
  verifyLoginOtp: async (b: { challenge_id: string; otp_code: string }) => normalizeAuthResponse(await api<{ user: UserPayload; token: string; token_type: string }>('POST', '/auth/verify-otp', { body: b })),
  logout: () => api<void>('POST', '/auth/logout'),
  me: async () => normalizeUser(await api<UserPayload | { data: UserPayload }>('GET', '/auth/me')),
  submitDocument: (b: { specialty_type: T.SpecialtyType; file_id: number }) => api<T.IntervenantProfile>('POST', '/intervenants/verification-document', { body: b }),
  intervenantReviews: async (id: number, page = 1) => {
    const result = await api<{ data: T.Review[]; meta?: T.Page<T.Review>['meta']; summary?: { average?: number; count?: number; average_rating?: number | null; review_count?: number; completed_missions?: number } }>('GET', `/intervenants/${id}/reviews`, { query: { page, per_page: 15 } });
    return {
      ...result,
      summary: result.summary && {
        average: result.summary.average ?? result.summary.average_rating ?? undefined,
        count: result.summary.count ?? result.summary.review_count,
        completed_missions: result.summary.completed_missions,
      },
    };
  },
  uploadFile: (file: File, type: T.FileObject['type']) => { const f = new FormData(); f.append('file', file); f.append('type', type); return api<T.FileObject>('POST', '/files', { form: f }); },
  requests: (q?: { type?: string; status?: string; page?: number }) => api<T.Page<T.RequestDto>>('GET', '/requests', { query: { ...q, per_page: 50 } }),
  myIntervenantProfile: () => api<T.IntervenantProfile>('GET', '/intervenants/me'),
  request: (id: number) => api<T.RequestDto>('GET', `/requests/${id}`),
  createRequest: (b: T.CreateRequestBody) => api<T.RequestDto>('POST', '/requests', { body: b }),
  updateRequest: (id: number, b: Partial<T.RequestDto>) => api<T.RequestDto>('PATCH', `/requests/${id}`, { body: b }),
  cancelRequest: (id: number) => api<T.RequestDto>('POST', `/requests/${id}/cancel`),
  offers: (id: number) => api<{ data: T.Offer[] }>('GET', `/requests/${id}/offers`),
  createOffer: (id: number, b: { price: number; estimated_delay_hours: number }) => api<T.Offer>('POST', `/requests/${id}/offers`, { body: b }),
  acceptOffer: (id: number) => api<T.AcceptOfferResponse>('POST', `/offers/${id}/accept`),
  missions: (status?: string, page?: number) => api<T.Page<T.Mission>>('GET', '/missions', { query: { status, page, per_page: 50 } }),
  mission: (id: number) => api<T.MissionDetail>('GET', `/missions/${id}`),
  addStep: (id: number, b: { step: 'en_cours' | 'preuve_deposee' | 'en_route'; note?: string; file_id?: number }) => api<T.MissionStep>('POST', `/missions/${id}/steps`, { body: b }),
  deliver: (id: number, delivery_code: string) => api<T.Mission>('POST', `/missions/${id}/deliver`, { body: { delivery_code } }),
  regenerateCode: (id: number) => api<{ delivery_code: string }>('POST', `/missions/${id}/delivery-code/regenerate`),
  review: (id: number, b: { rating: number; comment?: string }) => api<T.Review>('POST', `/missions/${id}/reviews`, { body: b }),
  messages: (id: number) => api<{ data: T.Message[] }>('GET', `/missions/${id}/messages`),
  sendMessage: (id: number, content: string) => api<T.Message>('POST', `/missions/${id}/messages`, { body: { content } }),
  callToken: (id: number) => api<T.CallToken>('POST', `/missions/${id}/call-token`),
  createPayment: (mission_id: number, milestone_id?: number | null, key = uuid()) => api<T.Payment>('POST', '/payments', { body: { mission_id, milestone_id: milestone_id ?? null }, headers: { 'Idempotency-Key': key } }),
  payment: (id: number) => api<T.Payment>('GET', `/payments/${id}`),
  verifyPaymentOtp: (id: number, otp_code: string) => api<T.Payment>('POST', `/payments/${id}/verify-otp`, { body: { otp_code } }),
  resendPaymentOtp: (id: number) => api<{ expires_at: string; otp_code?: string }>('POST', `/payments/${id}/resend-otp`),
  confirmClient: (id: number) => api<T.Payment>('POST', `/payments/${id}/confirm-client`),
  confirmIntervenant: (id: number) => api<T.Payment>('POST', `/payments/${id}/confirm-intervenant`),
  receipt: (id: number) => api<T.PaymentReceipt>('GET', `/payments/${id}/receipt`),
  openDispute: (paymentId: number, b: { reason: string }) => api<T.Dispute>('POST', `/payments/${paymentId}/disputes`, { body: b }),
  disputes: (status?: string, page?: number) => api<T.Page<T.Dispute>>('GET', '/disputes', { query: { status, page, per_page: 50 } }),
  dispute: (id: number) => api<T.DisputeDetail>('GET', `/disputes/${id}`),
  resolveDispute: (id: number, decision: 'versement' | 'remboursement') => api<T.Dispute>('POST', `/disputes/${id}/resolve`, { body: { decision } }),
  modIntervenants: (status?: string, page?: number) => api<T.Page<T.IntervenantProfile>>('GET', '/moderation/intervenants', { query: { status, page, per_page: 50 } }),
  modMissions: (status?: T.MissionStatus, page?: number) => api<T.Page<T.Mission>>('GET', '/moderation/missions', { query: { status, page, per_page: 50 } }),
  decideIntervenant: (id: number, b: { decision: 'approve' | 'reject'; reason?: string }) => api<T.IntervenantProfile>('POST', `/moderation/intervenants/${id}/decision`, { body: b }),
  alerts: (status?: string, page?: number) => api<T.Page<T.Alert>>('GET', '/moderation/alerts', { query: { status, page, per_page: 50 } }),
  decideAlert: (id: number, decision: 'ignorer' | 'avertir' | 'restreindre') => api<T.Alert>('POST', `/moderation/alerts/${id}/decision`, { body: { decision } }),
  adminUsers: async (q?: { role?: string; status?: string; page?: string; per_page?: string }) => {
    const result = await api<T.Page<UserPayload>>('GET', '/admin/users', { query: { ...q, per_page: q?.per_page ?? '50' } });
    return { ...result, data: result.data.map((user) => normalizeUser(user)) };
  },
  updateUser: async (id: number, b: { role?: T.UserRole; status?: T.UserStatus }) => normalizeUser(await api<UserPayload | { data: UserPayload }>('PATCH', `/admin/users/${id}`, { body: b })),
  settings: () => api<{ data: T.Setting[] }>('GET', '/admin/settings'),
  updateSetting: (b: T.Setting) => api<T.Setting>('PATCH', '/admin/settings', { body: b }),
  auditLogs: () => api<T.Page<T.AuditLog>>('GET', '/admin/audit-logs', { query: { per_page: 100 } }),
};
