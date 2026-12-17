/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Serveur simulé en mémoire (VITE_USE_MOCK=true) : permet de démontrer tous les écrans sans back-end.
 * Comptes : ama@exemple.com (client), koffi@exemple.com (intervenant), responsable@exemple.com, admin@exemple.com
 * Mot de passe : demo1234 · Code OTP : 482915 · Code de remise : 482913
 */
import type * as T from './types';
import type { ReqOpts } from './client';

class MockError extends Error {
  constructor(public status: number, message: string, public errors?: Record<string, string[]>) { super(message); }
}
const fail = (status: number, message: string, errors?: Record<string, string[]>): never => { throw new MockError(status, message, errors); };
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const now = () => new Date().toISOString();
const OTP = '482915';
const DELIVERY = '482913';
const demoDate = (daysAgo: number, hour: number, minute: number) => {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
};

interface DbUser extends T.User { email: string; password: string; specialty?: T.SpecialtyType; profile?: T.IntervenantProfile }
const users: DbUser[] = [
  { id: 1, pseudonym: 'Ama', email: 'ama@exemple.com', password: 'demo1234', role: 'client', status: 'actif' },
  { id: 2, pseudonym: 'Koffi', email: 'koffi@exemple.com', password: 'demo1234', role: 'intervenant', status: 'actif', specialty: 'livreur' },
  { id: 4, pseudonym: 'Kodjo', email: 'kodjo@exemple.com', password: 'demo1234', role: 'intervenant', status: 'actif', specialty: 'livreur' },
  { id: 5, pseudonym: 'Afi', email: 'afi@exemple.com', password: 'demo1234', role: 'intervenant', status: 'actif', specialty: 'livreur' },
  { id: 6, pseudonym: 'Responsable 1', email: 'responsable@exemple.com', password: 'demo1234', role: 'responsable', status: 'actif' },
  { id: 7, pseudonym: 'Admin', email: 'admin@exemple.com', password: 'demo1234', role: 'administrateur', status: 'actif' },
  { id: 8, pseudonym: 'Mawuli', email: 'mawuli@exemple.com', password: 'demo1234', role: 'intervenant', status: 'en_attente', specialty: 'prestataire' },
  { id: 9, pseudonym: 'Essi', email: 'essi@exemple.com', password: 'demo1234', role: 'intervenant', status: 'en_attente', specialty: 'gardien' },
];
users.filter((u) => u.role === 'intervenant').forEach((u) => {
  u.profile = { user_id: u.id, pseudonym: u.pseudonym, specialty_type: u.specialty!, document_file_id: 100 + u.id, status: u.status === 'actif' ? 'valide' : 'en_attente', rejection_reason: null };
});
const requests: T.RequestDto[] = [
  { id: 103, client_id: 1, type: 'course', title: 'Courses du marché', description: 'Courses au marché', status: 'attribuee', selected_offer_id: 507, location: 'Lomé', deadline: 'Demain', budget_max: 15000, items: [{ label: 'Courses du marché', quantity: 1 }], created_at: now() },
  { id: 102, client_id: 1, type: 'service', title: 'Plomberie, cuisine', description: 'Réparer la plomberie de la cuisine', status: 'publiee', category: 'Plomberie', location: 'Lomé', created_at: now() },
  { id: 101, client_id: 1, type: 'maison', title: 'Gardiennage d’une maison', description: 'Gardiennage et entretien', status: 'publiee', address: 'Lomé', created_at: now() },
  { id: 104, client_id: 1, type: 'service', title: 'Plomberie, cuisine', description: 'Réparer la plomberie de la cuisine', status: 'terminee', selected_offer_id: 510, category: 'Plomberie', location: 'Lomé', created_at: demoDate(1, 10, 0) },
];
const offers: T.Offer[] = [
  { id: 510, request_id: 104, intervenant_id: 5, intervenant_pseudonym: 'Afi', price: 14000, estimated_delay_hours: 24, status: 'retenue', created_at: demoDate(1, 9, 0) },
  ...[101, 102].flatMap((request_id, requestIndex) => [2, 4, 5].map((intervenant_id, offerIndex) => ({
    id: 501 + requestIndex * 3 + offerIndex,
    request_id,
    intervenant_id,
    intervenant_pseudonym: users.find((u) => u.id === intervenant_id)!.pseudonym,
    price: 12000 + offerIndex * 1000,
    estimated_delay_hours: 4 + offerIndex,
    status: 'proposee' as const,
    created_at: now(),
  }))),
  ...[2, 4, 5].map((intervenant_id, offerIndex) => ({
    id: 507 + offerIndex,
    request_id: 103,
    intervenant_id,
    intervenant_pseudonym: users.find((u) => u.id === intervenant_id)!.pseudonym,
    price: 12000 + offerIndex * 1000,
    estimated_delay_hours: 4 + offerIndex,
    status: (intervenant_id === 2 ? 'retenue' : 'cloturee') as T.Offer['status'],
    created_at: now(),
  })),
];
const missions: (T.Mission & { steps: T.MissionStep[]; code: string; attempts: number })[] = [
  {
    id: 602,
    request_id: 104,
    offer_id: 510,
    status: 'confirmee',
    steps: [
      { id: 4, mission_id: 602, step: 'en_cours', created_by: 5, created_at: demoDate(1, 10, 0) },
      { id: 5, mission_id: 602, step: 'livree', created_by: 5, created_at: demoDate(1, 14, 0) },
    ],
    code: DELIVERY,
    attempts: 0,
  },
  {
    id: 601,
    request_id: 103,
    offer_id: 507,
    status: 'en_cours',
    steps: [
      { id: 1, mission_id: 601, step: 'en_cours', created_by: 2, created_at: now() },
      { id: 2, mission_id: 601, step: 'preuve_deposee', created_by: 2, created_at: now() },
      { id: 3, mission_id: 601, step: 'en_route', created_by: 2, created_at: now() },
    ],
    code: DELIVERY,
    attempts: 0,
  },
];
const payments: T.Payment[] = [{ id: 701, mission_id: 601, amount: 12500, currency: 'XOF', status: 'litige' }];
const messages: T.Message[] = [
  { id: 801, mission_id: 601, content: 'Je vous attends au marché.', masked: false, sender: { id: 2, pseudonym: 'Koffi' }, created_at: demoDate(0, 9, 37) },
  { id: 802, mission_id: 601, content: 'Je suis devant le marché.', masked: false, sender: { id: 2, pseudonym: 'Koffi' }, created_at: demoDate(0, 9, 42) },
  { id: 804, mission_id: 601, content: 'J’ai livré les courses.', masked: false, sender: { id: 2, pseudonym: 'Koffi' }, created_at: demoDate(0, 9, 50) },
  { id: 805, mission_id: 601, content: 'La marque demandée n’était pas disponible.', masked: false, sender: { id: 1, pseudonym: 'Samuel' }, created_at: demoDate(0, 9, 55) },
  { id: 803, mission_id: 602, content: 'Le devis est prêt, je peux passer samedi.', masked: false, sender: { id: 5, pseudonym: 'Afi' }, created_at: demoDate(1, 14, 0) },
];
const disputes: T.DisputeDetail[] = [{
  id: 901,
  payment_id: 701,
  opened_by: 1,
  reason: 'L’huile livrée n’est pas la marque demandée.',
  status: 'ouvert',
  payment: payments[0],
  mission_steps: missions[1].steps,
  files: [
    { id: 901, type: 'recu_achat', mime: 'image/jpeg', size: 145000, created_at: now() },
    { id: 902, type: 'preuve_etape', mime: 'image/jpeg', size: 238000, created_at: now() },
  ],
  messages: messages.filter((m) => m.mission_id === 601),
}];
const alerts: T.Alert[] = [{ id: 1, type: 'Numéro détecté', detection_log_id: 1, status: 'ouverte', source: 'Chat de mission', score: 0.86 }, { id: 2, type: 'Contact dans une description', detection_log_id: 2, status: 'ouverte', source: 'Demande', score: 0.74 }];
const reviews: T.Review[] = [
  { id: 1, mission_id: 90, author_id: 1, author_pseudonym: 'Samuel', intervenant_id: 2, rating: 4, comment: 'Livraison à temps, vous pouvez le faire confiance', created_at: new Date(Date.now() - 3 * 864e5).toISOString() },
  { id: 2, mission_id: 91, author_id: 1, author_pseudonym: 'Samuel', intervenant_id: 2, rating: 5, comment: 'Tout était en forme 👌👍', created_at: new Date(Date.now() - 5 * 864e5).toISOString() },
];
let settings: T.Setting[] = [
  { key: 'detection_mask_threshold', value: '0.80' }, { key: 'detection_alert_threshold', value: '0.70' },
  { key: 'detection_recidive_count', value: '3' }, { key: 'detection_recidive_window_days', value: '7' }, { key: 'dispute_delay_hours', value: '72' },
];
let seq = 1000;
const id = () => ++seq;
const challenges = new Map<string, number>();
let files = 0;

const PHONE = /(\+?\d[\d\s.\-()]{6,}\d)|(\b(neuf|zéro|zero|un|deux|trois|quatre|cinq|six|sept|huit)\b(\s+\b(neuf|zéro|zero|un|deux|trois|quatre|cinq|six|sept|huit)\b){3,})/i;
const EMAIL = /([\w.-]+\s?(@|arobase)\s?[\w.-]+)|whats?app|telegram|facebook|instagram/i;

import { tokenStore } from './client';

function me(): DbUser {
  const t = tokenStore.get();
  const u = t && users.find((x) => `mock-${x.id}` === t);
  return u || fail(401, 'Non authentifié.');
}
const pub = (u: DbUser): T.User => ({ id: u.id, pseudonym: u.pseudonym, role: u.role, status: u.status, consent_at: now() });
const reqOf = (m: { request_id: number }) => requests.find((r) => r.id === m.request_id)!;
const offerOf = (m: { offer_id: number }) => offers.find((o) => o.id === m.offer_id)!;
const clientOf = (m: { request_id: number }) => reqOf(m).client_id;
const mineMission = (m: { request_id: number; offer_id: number }, u: DbUser) => clientOf(m) === u.id || offerOf(m).intervenant_id === u.id || u.role === 'responsable';
function mdetail(m: (typeof missions)[number], u: DbUser): T.MissionDetail {
  const other = clientOf(m) === u.id ? offerOf(m).intervenant_id : clientOf(m);
  const pay = payments.filter((p) => p.mission_id === m.id).at(-1) ?? null;
  return { id: m.id, request_id: m.request_id, offer_id: m.offer_id, status: m.status, code_used_at: m.code_used_at, closed_at: m.closed_at, steps: m.steps, payment: pay, counterpart: { id: other, pseudonym: users.find((x) => x.id === other)!.pseudonym } };
}
const page = <X,>(data: X[]) => ({ data, meta: { current_page: 1, last_page: 1, per_page: 50, total: data.length } });

type Handler = (p: { params: string[]; body: any; query: Record<string, any>; form?: FormData }) => unknown;
const routes: [string, RegExp, Handler][] = [];
const on = (m: string, path: string, h: Handler) => routes.push([m, new RegExp('^' + path.replace(/:id/g, '(\\d+)') + '$'), h]);

// Les handlers gardent l'état en mémoire et reproduisent les réponses utilisées par le client API.
on('POST', '/auth/register', ({ body }) => {
  if (users.some((u) => u.email === body.email)) fail(422, 'Données invalides.', { email: ['Cet e-mail est déjà utilisé.'] });
  const u: DbUser = { id: id(), pseudonym: body.pseudonym, email: body.email, password: body.password, role: body.role, status: body.role === 'intervenant' ? 'en_attente' : 'actif' };
  users.push(u);
  return { user: pub(u), token: `mock-${u.id}`, token_type: 'Bearer' };
});
on('POST', '/auth/login', ({ body }) => {
  const u = users.find((x) => x.email === body.email && x.password === body.password) ?? fail(401, 'Identifiants incorrects.');
  const c = `ch-${id()}`; challenges.set(c, u.id);
  return { challenge_id: c, expires_at: new Date(Date.now() + 300000).toISOString() };
});
on('POST', '/auth/resend-otp', ({ body }) => {
  if (!challenges.has(body.challenge_id)) fail(401, 'Code expiré.');
  return { challenge_id: body.challenge_id, expires_at: new Date(Date.now() + 300000).toISOString() };
});
on('POST', '/auth/verify-otp', ({ body }) => {
  const uid = challenges.get(body.challenge_id) ?? fail(422, 'Code expiré.');
  if (body.otp_code !== OTP) fail(422, 'Code incorrect.');
  return { user: pub(users.find((x) => x.id === uid)!), token: `mock-${uid}`, token_type: 'Bearer' };
});
on('POST', '/auth/logout', () => undefined);
on('GET', '/auth/me', () => pub(me()));
on('POST', '/files', ({ form }) => { void form; return { id: ++files + 200, type: (form?.get('type') as string) ?? 'preuve_etape', mime: 'image/jpeg', size: 1000, created_at: now() }; });
on('POST', '/intervenants/verification-document', ({ body }) => {
  const u = me(); u.specialty = body.specialty_type;
  u.profile = { user_id: u.id, pseudonym: u.pseudonym, specialty_type: body.specialty_type, document_file_id: body.file_id, status: 'en_attente', rejection_reason: null };
  u.status = 'en_attente'; return u.profile;
});
on('GET', '/intervenants/me', () => { const u = me(); return u.profile ?? fail(404, 'Profil intervenant introuvable.'); });
on('GET', '/intervenants/:id/reviews', ({ params }) => {
  const list = reviews.filter((r) => r.intervenant_id === +params[0]);
  return { data: list, summary: { average: 4.5, count: list.length, completed_missions: 27 } };
});
on('GET', '/requests', ({ query }) => {
  const u = me();
  let list = u.role === 'client' ? requests.filter((r) => r.client_id === u.id) : requests.filter((r) => r.status === 'publiee');
  if (query.type) list = list.filter((r) => r.type === query.type);
  if (query.status) list = list.filter((r) => r.status === query.status);
  return page(list.slice().reverse());
});
on('POST', '/requests', ({ body }) => {
  const u = me();
  const r: T.RequestDto = { id: id(), client_id: u.id, status: 'publiee', created_at: now(), description: '', ...body, quote_amount: body.quote_amount ?? null };
  if (body.milestones) r.milestones = body.milestones.map((m: any, i: number) => ({ id: id(), request_id: r.id, label: m.label, amount: m.amount, position: i + 1, status: 'a_payer' }));
  requests.push(r);
  [[2, 12500, 4], [5, 13000, 3], [4, 11000, 8]].forEach(([iid, price, h]) => offers.push({ id: id(), request_id: r.id, intervenant_id: iid, intervenant_pseudonym: users.find((x) => x.id === iid)!.pseudonym, price, estimated_delay_hours: h, status: 'proposee', created_at: now() }));
  return r;
});
on('GET', '/requests/:id', ({ params }) => {
  const r = requests.find((x) => x.id === +params[0]) ?? fail(404, 'Introuvable.');
  const u = me();
  const chosen = r.selected_offer_id && offers.find((o) => o.id === r.selected_offer_id)?.intervenant_id === u.id;
  return u.id === r.client_id || chosen ? r : { ...r, address: null };
});
on('PATCH', '/requests/:id', ({ params, body }) => Object.assign(requests.find((x) => x.id === +params[0])!, body));
on('POST', '/requests/:id/cancel', ({ params }) => { const r = requests.find((x) => x.id === +params[0])!; r.status = 'annulee'; return r; });
on('GET', '/requests/:id/offers', ({ params }) => ({ data: offers.filter((o) => o.request_id === +params[0]) }));
on('POST', '/requests/:id/offers', ({ params, body }) => {
  const u = me();
  const o: T.Offer = { id: id(), request_id: +params[0], intervenant_id: u.id, intervenant_pseudonym: u.pseudonym, price: body.price, estimated_delay_hours: body.estimated_delay_hours, status: 'proposee', created_at: now() };
  offers.push(o); return o;
});
on('POST', '/offers/:id/accept', ({ params }) => {
  const o = offers.find((x) => x.id === +params[0]) ?? fail(404, 'Introuvable.');
  const r = requests.find((x) => x.id === o.request_id)!;
  r.status = 'attribuee'; r.selected_offer_id = o.id;
  offers.filter((x) => x.request_id === r.id).forEach((x) => { x.status = x.id === o.id ? 'retenue' : 'cloturee'; });
  const m = { id: id(), request_id: r.id, offer_id: o.id, status: 'attribuee' as T.MissionStatus, steps: [], code: DELIVERY, attempts: 0 };
  missions.push(m); return { mission: m, delivery_code: DELIVERY };
});
on('GET', '/missions', () => {
  const u = me();
  return page(missions.filter((m) => mineMission(m, u)).map((m) => mdetail(m, u)).reverse());
});
on('GET', '/missions/:id', ({ params }) => {
  const u = me(); const m = missions.find((x) => x.id === +params[0]) ?? fail(404, 'Introuvable.');
  return mineMission(m, u) ? mdetail(m, u) : fail(403, 'Accès interdit.');
});
on('POST', '/missions/:id/steps', ({ params, body }) => {
  const u = me(); const m = missions.find((x) => x.id === +params[0])!;
  const s: T.MissionStep = { id: id(), mission_id: m.id, step: body.step, note: body.note ?? null, file_id: body.file_id ?? null, created_by: u.id, created_at: now() };
  m.steps.push(s); m.status = body.step; return s;
});
on('POST', '/missions/:id/deliver', ({ params, body }) => {
  const m = missions.find((x) => x.id === +params[0])!;
  if (m.attempts >= 3) fail(429, 'Trop d’essais. Saisie bloquée temporairement.');
  if (body.delivery_code !== m.code) { m.attempts++; fail(422, 'Code incorrect.', { delivery_code: ['Code incorrect.'] }); }
  m.status = 'livree'; m.code_used_at = now();
  m.steps.push({ id: id(), mission_id: m.id, step: 'livree', note: null, file_id: null, created_by: me().id, created_at: now() });
  const p = payments.find((x) => x.mission_id === m.id); if (p) p.confirmation_deadline_at = new Date(Date.now() + 72 * 36e5).toISOString();
  return m;
});
on('POST', '/missions/:id/delivery-code/regenerate', ({ params }) => { const m = missions.find((x) => x.id === +params[0])!; m.code = String(Math.floor(100000 + Math.random() * 899999)); m.attempts = 0; return { delivery_code: m.code }; });
on('POST', '/missions/:id/reviews', ({ params, body }) => {
  const u = me(); const m = missions.find((x) => x.id === +params[0])!;
  const rv: T.Review = { id: id(), mission_id: m.id, author_id: u.id, author_pseudonym: u.pseudonym, intervenant_id: offerOf(m).intervenant_id, rating: body.rating, comment: body.comment ?? null, created_at: now() };
  reviews.push(rv); return rv;
});
on('GET', '/missions/:id/messages', ({ params }) => ({ data: messages.filter((x) => x.mission_id === +params[0]) }));
on('POST', '/missions/:id/messages', ({ params, body }) => {
  const u = me(); const text: string = body.content;
  const masked = PHONE.test(text) || EMAIL.test(text);
  const msg: T.Message = { id: id(), mission_id: +params[0], content: masked ? 'Message masqué : les coordonnées personnelles ne peuvent pas être échangées.' : text, masked, sender: { id: u.id, pseudonym: u.pseudonym }, created_at: now() };
  messages.push(msg); if (masked) alerts.push({ id: id(), type: 'Numéro détecté', detection_log_id: id(), status: 'ouverte', source: 'Chat de mission', score: 0.86 });
  return msg;
});
on('POST', '/missions/:id/call-token', () => ({ token: 'mock-livekit-token', expires_at: new Date(Date.now() + 600000).toISOString(), identity: me().pseudonym }));
on('POST', '/payments', ({ body }) => {
  const m = missions.find((x) => x.id === body.mission_id) ?? fail(404, 'Introuvable.');
  const ex = payments.find((p) => p.mission_id === m.id && p.status !== 'echec' && !body.milestone_id);
  if (ex) return ex;
  const p: T.Payment = { id: id(), mission_id: m.id, milestone_id: body.milestone_id ?? null, amount: offerOf(m).price, currency: 'XOF', status: 'initie', provider_reference: null };
  payments.push(p); return p;
});
on('GET', '/payments/:id', ({ params }) => payments.find((p) => p.id === +params[0]) ?? fail(404, 'Introuvable.'));
on('POST', '/payments/:id/resend-otp', ({ params }) => {
  const p = payments.find((x) => x.id === +params[0]) ?? fail(404, 'Introuvable.');
  if (p.status !== 'initie') fail(409, 'Ce paiement n’attend plus de code de confirmation.');
  return { expires_at: new Date(Date.now() + 300000).toISOString(), otp_code: OTP };
});
on('POST', '/payments/:id/verify-otp', ({ params, body }) => {
  const p = payments.find((x) => x.id === +params[0]) ?? fail(404, 'Introuvable.');
  if (p.status !== 'initie') fail(409, 'Ce paiement n’attend plus de code de confirmation.');
  if (body.otp_code !== OTP) fail(422, 'Code incorrect.', { otp_code: ['Code incorrect.'] });
  p.status = 'attente_fonds';
  setTimeout(() => { p.status = 'sequestre'; p.provider_reference = `RD-${String(p.id).padStart(6, '0')}`; const m = missions.find((x) => x.id === p.mission_id)!; if (m.status === 'attribuee') m.status = 'en_cours'; }, 1200);
  return p;
});
on('POST', '/payments/:id/confirm-client', ({ params }) => { const p = payments.find((x) => x.id === +params[0])!; p.status = 'versement_envoye'; p.confirmed_client_at = now(); return p; });
on('POST', '/payments/:id/confirm-intervenant', ({ params }) => {
  const p = payments.find((x) => x.id === +params[0])!; p.status = 'cloture'; p.confirmed_intervenant_at = now();
  const m = missions.find((x) => x.id === p.mission_id)!; m.status = 'confirmee'; m.closed_at = now(); requests.find((r) => r.id === m.request_id)!.status = 'terminee'; return p;
});
on('GET', '/payments/:id/receipt', ({ params }) => {
  const p = payments.find((x) => x.id === +params[0])!;
  return { payment: p, ledger_entries: [], issued_at: now(), reference: p.provider_reference ?? `RD-${String(p.id).padStart(6, '0')}` };
});
on('POST', '/payments/:id/disputes', ({ params, body }) => {
  const p = payments.find((x) => x.id === +params[0])!; p.status = 'litige';
  const d: T.DisputeDetail = { id: id(), payment_id: p.id, opened_by: me().id, reason: body.reason, status: 'ouvert', payment: p, mission_steps: missions.find((m) => m.id === p.mission_id)!.steps, files: [], messages: messages.filter((m) => m.mission_id === p.mission_id) };
  disputes.push(d); return d;
});
on('GET', '/disputes', ({ query }) => page(disputes.filter((d) => !query.status || d.status === query.status)));
on('GET', '/disputes/:id', ({ params }) => disputes.find((d) => d.id === +params[0]) ?? fail(404, 'Introuvable.'));
on('POST', '/disputes/:id/resolve', ({ params, body }) => {
  const d = disputes.find((x) => x.id === +params[0])!; d.status = 'tranche'; d.decision = body.decision; d.decided_by = me().id; d.decided_at = now();
  const p = payments.find((x) => x.id === d.payment_id)!; p.status = body.decision === 'versement' ? 'cloture' : 'rembourse'; return d;
});
on('GET', '/moderation/intervenants', ({ query }) => page(users.filter((u) => u.profile && (!query.status || u.profile.status === query.status)).map((u) => u.profile!)));
on('POST', '/moderation/intervenants/:id/decision', ({ params, body }) => {
  const u = users.find((x) => x.id === +params[0])!; const ok = body.decision === 'approve';
  u.status = ok ? 'actif' : 'rejete'; u.profile = { ...u.profile!, status: ok ? 'valide' : 'rejete', rejection_reason: ok ? null : body.reason ?? 'Pièce refusée.' }; return u.profile;
});
on('GET', '/moderation/alerts', ({ query }) => page(alerts.filter((a) => !query.status || a.status === query.status)));
on('POST', '/moderation/alerts/:id/decision', ({ params, body }) => { const a = alerts.find((x) => x.id === +params[0])!; a.status = 'traitee'; a.decision = body.decision; return a; });
on('GET', '/admin/users', ({ query }) => page(users.filter((u) => (!query.role || u.role === query.role)).map(pub)));
on('PATCH', '/admin/users/:id', ({ params, body }) => Object.assign(users.find((u) => u.id === +params[0])!, body));
on('GET', '/admin/settings', () => ({ data: settings }));
on('PATCH', '/admin/settings', ({ body }) => { settings = settings.map((s) => (s.key === body.key ? body : s)); return body; });
on('GET', '/moderation/missions', ({ query }) => page(missions.filter((m) => !query.status || m.status === query.status).map((m) => ({ id: m.id, request_id: m.request_id, offer_id: m.offer_id, status: m.status, code_used_at: m.code_used_at, closed_at: m.closed_at }))));
const auditLogs: T.AuditLog[] = [
  { id: 1, admin_id: 7, action: 'user.update', target: 'user:8', before: { role: 'intervenant', status: 'actif' }, after: { role: 'intervenant', status: 'en_attente' }, created_at: demoDate(0, 9, 12) },
  { id: 2, admin_id: 7, action: 'setting.update', target: 'setting:dispute_delay_hours', before: { value: '48' }, after: { value: '72' }, created_at: demoDate(1, 16, 40) },
];
on('GET', '/admin/audit-logs', () => page(auditLogs.slice().reverse()));

export async function mockRequest(method: string, path: string, opts: ReqOpts) {
  await wait();
  for (const [m, re, h] of routes) {
    const match = m === method && re.exec(path);
    if (match) {
      try { return JSON.parse(JSON.stringify(h({ params: match.slice(1), body: opts.body, query: opts.query ?? {}, form: opts.form }) ?? null)) ?? undefined; }
      catch (e) {
        if (e instanceof MockError) { const { ApiError } = await import('./client'); throw new ApiError(e.status, e.message, e.errors); }
        throw e;
      }
    }
  }
  const { ApiError } = await import('./client');
  throw new ApiError(404, 'Route inconnue (mock).');
}
