import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useInfiniteQuery, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Bell, Camera, Check, ChevronRight, ClipboardList, Clock, List, MessageCircle, ReceiptText, Search, Settings, Shield, ShieldAlert, ShoppingBag, Users } from 'lucide-react';
import { Api, ApiError, fetchFileUrl } from '@/api/client';
import { useModerationChannel } from '@/lib/realtime';
import type { MissionStatus, Setting, UserRole, UserStatus } from '@/api/types';
import { fcfa, missionStatusLabel, roleLabel, specialtyLabel } from '@/lib/format';
import { Area, Avatar, Badge, BrandHeader, Button, Empty, ErrorNote, FooterStack, Loading, Pills, Screen, Tile } from '@/ui';

// Pagination « Charger plus » commune aux listes de modération.
function usePagedQuery<T extends { meta?: { current_page: number; last_page: number } }>(
  queryKey: readonly unknown[],
  queryFn: (page: number) => Promise<T>,
  options?: { refetchInterval?: number },
) {
  return useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => queryFn(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta && last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
    refetchInterval: options?.refetchInterval,
  });
}
function LoadMore({ q }: { q: { hasNextPage: boolean; isFetchingNextPage: boolean; fetchNextPage: () => void } }) {
  if (!q.hasNextPage) return null;
  return <div className="pb-6"><Button variant="secondary" onClick={() => q.fetchNextPage()} loading={q.isFetchingNextPage}>Charger plus</Button></div>;
}
const Count = ({ n }: { n?: number }) => <span className="flex size-8 items-center justify-center rounded-full bg-brand text-[14px] font-bold text-white">{n ?? '–'}</span>;
const HubCard = ({ to, icon, title, sub, n }: { to: string; icon: typeof Users; title: string; sub: string; n?: number }) => (
  <Link to={to} className="card focus-ring flex items-center gap-3.5"><Tile icon={icon} size={44} /><div className="flex-1"><p className="text-[17px] font-bold text-navy">{title}</p><p className="text-[13px] text-muted">{sub}</p></div>{n !== undefined ? <Count n={n} /> : <ChevronRight className="text-muted" aria-hidden />}</Link>
);

// Regroupe les outils de modération du responsable et d'administration de la plateforme.
/* ---------- 19 · Espace responsable ---------- */
export function StaffHomePage() {
  useModerationChannel();
  const iv = useQuery({ queryKey: ['mod', 'iv', 'en_attente'], queryFn: () => Api.modIntervenants('en_attente') });
  const al = useQuery({ queryKey: ['mod', 'al', 'ouverte'], queryFn: () => Api.alerts('ouverte') });
  const di = useQuery({ queryKey: ['disputes', 'ouvert'], queryFn: () => Api.disputes('ouvert') });
  const mi = useQuery({ queryKey: ['mod', 'mi'], queryFn: () => Api.modMissions() });
  const active = (mi.data?.data ?? []).filter((m) => ['attribuee', 'en_cours', 'preuve_deposee', 'en_route'].includes(m.status)).length;
  return (
    <Screen nav back={false} bell={false}>
      <BrandHeader />
      <h1 className="h1 mb-4 mt-4 px-1">Espace responsable</h1>
      <div className="flex flex-col gap-3">
        <HubCard to="/r/intervenants" icon={Users} title="Intervenants à valider" sub="Comptes en attente" n={iv.data?.data.length} />
        <HubCard to="/r/missions" icon={ClipboardList} title="Missions" sub="Supervision des missions" n={active} />
        <HubCard to="/r/alertes" icon={AlertTriangle} title="Alertes à examiner" sub="Détection de contacts" n={al.data?.data.length} />
        <HubCard to="/r/litiges" icon={ClipboardList} title="Litiges ouverts" sub="Paiements gelés" n={di.data?.data.length} />
      </div>
    </Screen>
  );
}

/* ---------- 32 · Intervenants ---------- */
export function ModIntervenantsPage() {
  const [tab, setTab] = useState('en_attente');
  const q = usePagedQuery(['mod', 'iv', tab], (page) => Api.modIntervenants(tab, page));
  const list = q.data?.pages.flatMap((p) => p.data) ?? [];
  const badge = { en_attente: ['À valider', 'sun'], valide: ['Validé', 'leaf'], rejete: ['Rejeté', 'danger'] } as const;
  return (
    <Screen title="Intervenants" nav>
      <Pills value={tab} onChange={setTab} options={[{ value: 'en_attente', label: 'À valider' }, { value: 'valide', label: 'Validés' }, { value: 'rejete', label: 'Rejetés' }]} />
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : q.isError ? <ErrorNote>{(q.error as Error).message}</ErrorNote> : !list.length ? <Empty>Aucun intervenant dans cette liste.</Empty> : list.map((p) => (
          <li key={p.user_id}><Link to={`/r/intervenants/${p.user_id}`} className="card focus-ring flex items-center gap-3"><Avatar name={p.pseudonym} size={44} /><div className="flex-1"><p className="text-[17px] font-bold text-navy">{p.pseudonym ?? `Intervenant ${p.user_id}`}</p><p className="text-[14px] text-muted">{specialtyLabel[p.specialty_type]}</p></div><Badge tone={badge[p.status][1]}>{badge[p.status][0]}</Badge></Link></li>
        ))}
      </ul>
      <LoadMore q={q} />
    </Screen>
  );
}

/* ---------- 14 · Validation d’un intervenant ---------- */
export function ModValidationPage() {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['mod', 'iv', 'all'], queryFn: async () => (await Promise.all(['en_attente', 'valide', 'rejete'].map((s) => Api.modIntervenants(s)))).flatMap((x) => x.data) });
  const p = q.data?.find((x) => x.user_id === id);
  const [img, setImg] = useState<string>(); const [reason, setReason] = useState(''); const [err, setErr] = useState('');
  useEffect(() => { if (p?.document_file_id) fetchFileUrl(p.document_file_id).then(setImg).catch(() => setImg(undefined)); }, [p?.document_file_id]);
  const m = useMutation({ mutationFn: (b: { decision: 'approve' | 'reject'; reason?: string }) => Api.decideIntervenant(id, b), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['mod'] }); nav('/r/intervenants', { replace: true }); }, onError: (e) => setErr(e instanceof ApiError ? e.friendly : 'Décision impossible.') });
  if (!p) return <Screen title="Validation">{q.isLoading ? <Loading /> : <ErrorNote>Profil introuvable.</ErrorNote>}</Screen>;
  const pending = p.status === 'en_attente';
  return (
    <Screen title={pending ? 'Valider un intervenant' : 'Compte intervenant'} footer={pending ? (
      <FooterStack>
        <Button variant="success" onClick={() => m.mutate({ decision: 'approve' })} loading={m.isPending} disabled={m.isPending}>Valider le compte</Button>
        <button
          onClick={() => (reason.trim().length < 5 ? setErr('Indiquez un motif (5 caractères minimum).') : m.mutate({ decision: 'reject', reason: reason.trim() }))}
          disabled={m.isPending}
          className="focus-ring flex h-11 w-full items-center justify-center rounded-full bg-white text-[16px] font-bold text-danger"
        >Rejeter</button>
      </FooterStack>) : undefined}>
      <div className="card flex items-center gap-3 py-3.5">
        <Avatar name={p.pseudonym} size={44} />
        <div className="flex-1">
          <p className="text-[17px] font-bold text-navy">{p.pseudonym ?? `Intervenant ${p.user_id}`}</p>
          <p className="text-[14px] text-muted">{specialtyLabel[p.specialty_type]}</p>
        </div>
        <Badge tone={pending ? 'sun' : p.status === 'valide' ? 'leaf' : 'danger'}>{pending ? 'À valider' : p.status === 'valide' ? 'Validé' : 'Rejeté'}</Badge>
      </div>
      <div className="card mt-5 flex min-h-[150px] flex-col items-center justify-center">
        {img ? <img src={img} alt="Pièce justificative déposée" className="max-h-72 rounded-field object-contain" /> : (
          <>
            <ReceiptText size={24} strokeWidth={1.8} className="mb-3 text-navy" aria-hidden />
            <p className="text-[16px] font-semibold text-navy">Pièce justificative</p>
          </>
        )}
      </div>
      {!pending && p.rejection_reason && <p className="note mt-3 px-1">Motif du rejet : {p.rejection_reason}</p>}
      {pending && <Area label="Motif (en cas de rejet)" value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} placeholder="" />}
      <ErrorNote>{err}</ErrorNote>
    </Screen>
  );
}

/* ---------- 33 · Alertes ---------- */
const score = (s?: number) => (s === undefined ? '' : s.toFixed(2).replace('.', ','));
const alertSourceLabel = (source?: string) => ({
  chat: 'Chat de mission',
  description: 'Demande',
  profil: 'Profil',
  code: 'Code de remise',
}[source ?? ''] ?? source ?? '');
const alertTitle = (type: string) => ({
  contact_responsable: 'Contact détecté',
  contournement: 'Tentative de contournement',
  numero_fragmente: 'Numéro fragmenté',
  recidive: 'Récidive',
  code_remise: 'Code de remise suspect',
}[type] ?? type);
export function AlertsPage() {
  useModerationChannel();
  const [tab, setTab] = useState('ouverte');
  const q = usePagedQuery(['mod', 'al', tab], (page) => Api.alerts(tab, page), { refetchInterval: 15000 });
  const list = q.data?.pages.flatMap((p) => p.data) ?? [];
  return (
    <Screen title="Alertes" nav>
      <Pills value={tab} onChange={setTab} options={[{ value: 'ouverte', label: 'À traiter' }, { value: 'traitee', label: 'Traitées' }]} />
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : q.isError ? <ErrorNote>{(q.error as Error).message}</ErrorNote> : !list.length ? <Empty>Aucune alerte.</Empty> : list.map((a) => (
          <li key={a.id}><Link to={`/r/alertes/${a.id}`} className="card focus-ring flex items-center gap-3"><Tile icon={ShieldAlert} tone="brand" size={44} /><div className="flex-1"><p className="text-[17px] font-bold text-navy">{alertTitle(a.type)}</p><p className="text-[13px] text-muted">{[alertSourceLabel(a.detection?.source) || a.source?.split(' ')[0], a.detection?.score !== undefined || a.score !== undefined ? `score ${score(a.detection?.score ?? a.score)}` : ''].filter(Boolean).join(' · ') || `Détection n° ${a.detection_log_id}`}</p></div><Badge tone={a.status === 'ouverte' ? 'sun' : 'leaf'}>{a.status === 'ouverte' ? 'À traiter' : 'Traitée'}</Badge></Link></li>
        ))}
      </ul>
      <LoadMore q={q} />
    </Screen>
  );
}

/* ---------- 20 · Examiner une alerte ---------- */
export function AlertDetailPage() {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['mod', 'al', 'all'], queryFn: async () => (await Promise.all(['ouverte', 'traitee'].map((s) => Api.alerts(s)))).flatMap((x) => x.data) });
  const a = q.data?.find((x) => x.id === id);
  const m = useMutation({ mutationFn: (d: 'ignorer' | 'avertir' | 'restreindre') => Api.decideAlert(id, d), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['mod'] }); nav('/r/alertes', { replace: true }); } });
  if (!a) return <Screen title="Examiner une alerte">{q.isLoading ? <Loading /> : <ErrorNote>Alerte introuvable.</ErrorNote>}</Screen>;
  const open = a.status === 'ouverte';
  const detectionDescription = a.detection
    ? a.detection.decision === 'masque' ? 'Contenu masqué avant diffusion.' : 'Contenu autorisé.'
    : 'Détails de détection indisponibles.';
  return (
    <Screen title="Examiner une alerte" footer={open ? <FooterStack><Button onClick={() => m.mutate('restreindre')} loading={m.isPending}>Restreindre le compte</Button><Button variant="secondary" onClick={() => m.mutate('avertir')} disabled={m.isPending}>Avertir l’utilisateur</Button><Button variant="secondary" onClick={() => m.mutate('ignorer')} disabled={m.isPending}>Ignorer</Button></FooterStack> : undefined}>
      <div className="card"><div className="flex items-start justify-between"><p className="text-[18px] font-bold text-navy">{alertTitle(a.type)}</p><Badge tone={open ? 'sun' : 'leaf'}>{open ? 'À traiter' : 'Traitée'}</Badge></div>
        <div className="row mt-2"><span className="text-[15px] text-muted">Source</span><span className="text-[15px] font-bold text-navy">{alertSourceLabel(a.detection?.source) || a.source || '—'}</span></div>
        <div className="row"><span className="text-[15px] text-muted">Score</span><span className="text-[15px] font-bold text-navy">{score(a.detection?.score ?? a.score) || '—'}</span></div>
        {a.detection?.pseudonym && <div className="row"><span className="text-[15px] text-muted">Utilisateur</span><span className="text-[15px] font-bold text-navy">{a.detection.pseudonym}</span></div>}
        {a.detection?.rules.length ? <div className="row"><span className="text-[15px] text-muted">Règles</span><span className="text-right text-[13px] text-ink">{a.detection.rules.join(', ')}</span></div> : null}
        {a.detection?.message_content && (
          <div className="mt-3 rounded-lg bg-gray-50 p-3">
            <p className="text-[13px] font-semibold text-muted mb-1">Contenu détecté :</p>
            <p className="text-[14px] text-ink whitespace-pre-wrap">{a.detection.message_content}</p>
          </div>
        )}
      </div>
      <div className="card mt-3 flex items-start gap-3"><ShieldAlert className="mt-0.5 text-brand" size={22} aria-hidden /><div><p className="text-[16px] font-bold text-navy">Décision du filtre</p><p className="text-[14px] text-muted">{detectionDescription}</p></div></div>
      {!open && a.decision && <p className="note mt-3 px-1">Décision : {a.decision}</p>}
      <p className="note mt-4 px-1">La restriction d’un compte est enregistrée dans le journal.</p>
      <ErrorNote>{m.error instanceof ApiError ? m.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}

/* ---------- 37 · Missions (supervision) ---------- */
const missionGroups: Record<string, MissionStatus[]> = {
  actives: ['attribuee', 'en_cours', 'preuve_deposee', 'en_route'],
  livrees: ['livree'],
  cloturees: ['confirmee', 'annulee'],
};
const missionTone = (s: MissionStatus) => (s === 'annulee' ? 'danger' : ['confirmee', 'livree'].includes(s) ? 'leaf' : 'sun') as 'danger' | 'leaf' | 'sun';
export function ModMissionsPage() {
  const [tab, setTab] = useState('actives');
  const q = usePagedQuery(['mod', 'mi'], (page) => Api.modMissions(undefined, page), { refetchInterval: 15000 });
  const list = (q.data?.pages.flatMap((p) => p.data) ?? []).filter((m) => missionGroups[tab].includes(m.status));
  return (
    <Screen title="Missions" nav>
      <Pills value={tab} onChange={setTab} options={[{ value: 'actives', label: 'En cours' }, { value: 'livrees', label: 'Livrées' }, { value: 'cloturees', label: 'Clôturées' }]} />
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : q.isError ? <ErrorNote>{(q.error as Error).message}</ErrorNote> : !list.length ? <Empty>Aucune mission dans cette liste.</Empty> : list.map((m) => (
          <li key={m.id} className="card flex items-center gap-3 py-3.5">
            <Tile icon={ClipboardList} tone="brand" size={44} />
            <div className="min-w-0 flex-1">
              <p className="text-[17px] font-bold text-navy">Mission n°{m.id}</p>
              <p className="text-[13px] text-muted">Demande n°{m.request_id} · Offre n°{m.offer_id}</p>
            </div>
            <Badge tone={missionTone(m.status)}>{missionStatusLabel[m.status]}</Badge>
          </li>
        ))}
      </ul>
      <LoadMore q={q} />
    </Screen>
  );
}

/* ---------- 34 · Litiges ---------- */
export function DisputesPage() {
  const [tab, setTab] = useState('ouvert');
  const q = usePagedQuery(['disputes', tab], (page) => Api.disputes(tab, page));
  const list = q.data?.pages.flatMap((p) => p.data) ?? [];
  const det = useQueries({ queries: list.map((d) => ({ queryKey: ['dispute', d.id], queryFn: () => Api.dispute(d.id) })) });
  return (
    <Screen title="Litiges" nav>
      <Pills value={tab} onChange={setTab} options={[{ value: 'ouvert', label: 'Ouverts' }, { value: 'tranche', label: 'Décidés' }]} />
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : q.isError ? <ErrorNote>{(q.error as Error).message}</ErrorNote> : !list.length ? <Empty>Aucun litige.</Empty> : list.map((d, i) => {
          const detail = det[i]?.data;
          const requestTitle = detail?.request?.titre ?? 'Demande sans titre';
          const amount = detail?.payment?.amount ?? 0;
          return (
            <li key={d.id}>
              <Link to={`/r/litiges/${d.id}`} className="card focus-ring flex items-center gap-3 py-3.5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-[11px] bg-brand text-white"><ShoppingBag size={21} strokeWidth={1.9} aria-hidden /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[17px] font-bold text-navy">{requestTitle}</p>
                  <p className="mt-0.5 truncate text-[13px] text-muted">{fcfa(amount)} · {d.reason}</p>
                </div>
                <Badge tone={d.status === 'ouvert' ? 'sun' : 'leaf'}>{d.status === 'ouvert' ? 'Ouvert' : 'Décidé'}</Badge>
                <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
              </Link>
            </li>
          );
        })}
      </ul>
      <LoadMore q={q} />
    </Screen>
  );
}

/* ---------- 12 · Litige à trancher ---------- */
export function DisputeDetailPage() {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['dispute', id], queryFn: () => Api.dispute(id) });
  const [choice, setChoice] = useState<'versement' | 'remboursement' | ''>('');
  const m = useMutation({ mutationFn: () => Api.resolveDispute(id, choice as 'versement'), onSuccess: async () => { await qc.invalidateQueries(); nav('/r/litiges', { replace: true }); } });
  const d = q.data;
  if (!d) return <Screen title="Litige à trancher">{q.isLoading ? <Loading /> : <ErrorNote>Litige introuvable.</ErrorNote>}</Screen>;
  const open = d.status === 'ouvert';
  const nFiles = (t: string) => d.files.filter((f) => f.type === t).length;
  const proofs: [string, string, typeof ReceiptText][] = [
    ['Reçu d’achat', `${nFiles('recu_achat')} fichier${nFiles('recu_achat') > 1 ? 's' : ''}`, ReceiptText],
    ['Photo de livraison', `${nFiles('preuve_etape')} fichier${nFiles('preuve_etape') > 1 ? 's' : ''}`, Camera],
    ['Messages du chat', `${d.messages.length} message${d.messages.length > 1 ? 's' : ''}`, MessageCircle],
  ];
  return (
    <Screen title="Litige à trancher" footer={open ? <Button onClick={() => m.mutate()} loading={m.isPending} disabled={!choice}>Enregistrer la décision</Button> : undefined}>
      <div className="card">
        <div className="flex items-start justify-between">
          <p className="text-[16px] font-bold text-navy">Motif du client</p>
          <Badge tone={open ? 'sun' : 'leaf'}>{open ? 'Ouvert' : 'Décidé'}</Badge>
        </div>
        <p className="mt-2 text-[15px] leading-snug text-ink">{d.reason}</p>
      </div>
      <div className="card mt-3">
        <p className="mb-2 text-[16px] font-bold text-navy">Preuves</p>
        {proofs.map(([label, value, Icon]) => (
          <div key={label} className="flex items-center gap-3 py-2">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-[9px] bg-navy text-white"><Icon size={18} strokeWidth={1.8} aria-hidden /></span>
            <span className="flex-1 text-[15px] font-medium text-ink">{label}</span>
            <span className="text-[13px] text-muted">{value}</span>
          </div>
        ))}
      </div>
      <div className="card mt-3 flex min-h-[66px] items-center justify-between rounded-[13px] bg-navy py-3">
        <p className="text-[14px] font-semibold text-white">Paiement en séquestre</p>
        <p className="text-[18px] font-extrabold text-white">{fcfa(d.payment.amount)}</p>
      </div>
      {open ? (
        <fieldset className="mt-4 flex flex-col gap-2.5"><legend className="sr-only">Décision</legend>
          {([['versement', 'Verser à l’intervenant'], ['remboursement', 'Rembourser le client']] as const).map(([v, l]) => (
            <button key={v} role="radio" aria-checked={choice === v} onClick={() => setChoice(v)} className={`focus-ring h-[50px] rounded-full border text-[16px] font-semibold ${choice === v ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy'}`}>{l}</button>
          ))}
        </fieldset>
      ) : <p className="note mt-3 px-1">Décision : {d.decision === 'versement' ? 'versement à l’intervenant' : 'remboursement du client'}.</p>}
      <ErrorNote>{m.error instanceof ApiError ? m.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}

/* ---------- 21 · Admin accueil ---------- */
export function AdminHomePage() {
  return (
    <Screen nav back={false} bell={false}>
      <BrandHeader />
      <h1 className="h1 mb-4 mt-4 px-1">Espace administrateur</h1>
      <div className="flex flex-col gap-3"><HubCard to="/a/utilisateurs" icon={Users} title="Utilisateurs" sub="Comptes et rôles" /><HubCard to="/a/parametres" icon={Settings} title="Paramètres" sub="Seuils de détection, délai de litige" /><HubCard to="/a/journal" icon={List} title="Journal d’audit" sub="Actions d’administration" /></div>
    </Screen>
  );
}

/* ---------- 35 · Utilisateurs ---------- */
export function AdminUsersPage() {
  const [page, setPage] = useState(1);
  const [s, setS] = useState('');
  const q = useQuery({ 
    queryKey: ['admin', 'users', page], 
    queryFn: () => Api.adminUsers({ page: String(page), per_page: '50' }) 
  });
  const list = q.data?.data ?? [];
  const meta = q.data?.meta;
  const st = { actif: ['Actif', 'leaf'], en_attente: ['À valider', 'sun'], rejete: ['Rejeté', 'danger'], restreint: ['Restreint', 'danger'], suspendu: ['Suspendu', 'danger'] } as const;
  
  return (
    <Screen title="Utilisateurs" nav>
      <div className="relative"><Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden /><input aria-label="Rechercher un utilisateur" placeholder="Rechercher un utilisateur" value={s} onChange={(e) => setS(e.target.value)} className="input !pl-10" /></div>
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : q.isError ? <ErrorNote>{(q.error as Error).message}</ErrorNote> : !list.length ? <Empty>Aucun utilisateur.</Empty> : list
          .filter((u) => u.pseudonym.toLowerCase().includes(s.toLowerCase()))
          .map((u) => (
            <li key={u.id}><Link to={`/a/utilisateurs/${u.id}`} className="card focus-ring flex items-center gap-3"><Avatar name={u.pseudonym} size={44} /><div className="flex-1"><p className="text-[17px] font-bold text-navy">{u.pseudonym}</p><p className="text-[14px] text-muted">{roleLabel[u.role]}</p></div><Badge tone={st[u.status][1]}>{st[u.status][0]}</Badge></Link></li>
          ))}
      </ul>
      {meta && meta.last_page > 1 && (
        <div className="flex items-center justify-between pb-6">
          <Button variant="secondary" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>Précédent</Button>
          <span className="text-[14px] text-muted">Page {page} / {meta.last_page}</span>
          <Button variant="secondary" onClick={() => setPage(p => Math.min(meta.last_page, p + 1))} disabled={page === meta.last_page}>Suivant</Button>
        </div>
      )}
    </Screen>
  );
}

/* ---------- 22 · Modifier un rôle et statut ---------- */
export function AdminRolePage() {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'users'], queryFn: () => Api.adminUsers() });
  const u = q.data?.data.find((x) => x.id === id);
  const [role, setRole] = useState<UserRole>();
  const [status, setStatus] = useState<UserStatus>();
  const [showConfirm, setShowConfirm] = useState(false);
  
  const m = useMutation({ 
    mutationFn: () => Api.updateUser(id, { role, status }), 
    onSuccess: async () => { 
      await qc.invalidateQueries({ queryKey: ['admin'] }); 
      nav('/a/utilisateurs', { replace: true }); 
    } 
  });
  
  if (!u) return <Screen title="Modifier un rôle">{q.isLoading ? <Loading /> : <ErrorNote>Utilisateur introuvable.</ErrorNote>}</Screen>;
  
  const curRole = role ?? u.role;
  const curStatus = status ?? u.status;
  const hasChanges = role !== undefined || status !== undefined;
  const isSensitiveChange = curRole === 'administrateur' || curRole === 'responsable' || curStatus === 'suspendu' || curStatus === 'restreint';
  
  const statusOptions: { value: UserStatus; label: string }[] = [
    { value: 'actif', label: 'Actif' },
    { value: 'restreint', label: 'Restreint' },
    { value: 'suspendu', label: 'Suspendu' },
  ];
  
  // Pour les intervenants, on ne montre pas les statuts de vérification
  const filteredStatusOptions = u.role === 'intervenant' 
    ? statusOptions 
    : statusOptions.filter(s => !['en_attente', 'rejete'].includes(s.value));
  
  return (
    <Screen title="Modifier un rôle" footer={
      <div className="flex flex-col gap-2">
        {isSensitiveChange && hasChanges && (
          <p className="text-[13px] text-amber-600 font-semibold text-center">
            ⚠️ Attention : modification de privilèges ou suspension
          </p>
        )}
        <Button onClick={() => {
          if (isSensitiveChange && hasChanges) {
            setShowConfirm(true);
          } else {
            m.mutate();
          }
        }} loading={m.isPending} disabled={!hasChanges}>
          Enregistrer
        </Button>
      </div>
    }>
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-navy mb-3">Confirmer la modification</h3>
            <p className="text-[14px] text-muted mb-4">
              Vous êtes sur le point de modifier les privilèges ou le statut de cet utilisateur. Cette action est irréversible et sera journalisée.
            </p>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setShowConfirm(false)}>Annuler</Button>
              <Button onClick={() => { setShowConfirm(false); m.mutate(); }}>Confirmer</Button>
            </div>
          </div>
        </div>
      )}
      
      <div className="card flex items-center gap-3 py-3.5">
        <Avatar name={u.pseudonym} size={40} />
        <div>
          <p className="text-[17px] font-bold text-ink">{u.pseudonym}</p>
          <p className="text-[13px] text-muted">Rôle actuel : {roleLabel[u.role]} · Statut : {u.status}</p>
        </div>
      </div>
      
      <fieldset className="mt-3">
        <legend className="mb-2 px-1 text-[13px] font-bold text-ink">Nouveau rôle</legend>
        <div role="radiogroup" className="flex flex-col gap-2.5">
          {(Object.keys(roleLabel) as UserRole[]).map((r) => (
            <button key={r} type="button" role="radio" aria-checked={curRole === r} onClick={() => setRole(r)}
              className={`focus-ring flex h-12 items-center justify-between rounded-field border px-3.5 text-left text-[15px] font-semibold ${curRole === r ? 'border-2 border-navy bg-white text-navy' : 'border-transparent bg-white text-ink shadow-card'}`}>
              {roleLabel[r]}{curRole === r && <Check size={18} strokeWidth={2} className="text-navy" aria-hidden />}
            </button>
          ))}
        </div>
      </fieldset>
      
      <fieldset className="mt-4">
        <legend className="mb-2 px-1 text-[13px] font-bold text-ink">Statut du compte</legend>
        <div role="radiogroup" className="flex flex-col gap-2.5">
          {filteredStatusOptions.map((s) => (
            <button key={s.value} type="button" role="radio" aria-checked={curStatus === s.value} onClick={() => setStatus(s.value)}
              className={`focus-ring flex h-12 items-center justify-between rounded-field border px-3.5 text-left text-[15px] font-semibold ${curStatus === s.value ? 'border-2 border-navy bg-white text-navy' : 'border-transparent bg-white text-ink shadow-card'}`}>
              {s.label}{curStatus === s.value && <Check size={18} strokeWidth={2} className="text-navy" aria-hidden />}
            </button>
          ))}
        </div>
      </fieldset>
      
      <p className="note mt-2 px-1">Chaque changement de rôle ou statut est journalisé.</p>
      <ErrorNote>{m.error instanceof ApiError ? m.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}

/* ---------- 36 · Paramètres ---------- */
const labelOf = (k: string) => /mask/.test(k) ? 'Seuil de masquage' : /alert/.test(k) ? 'Seuil d’alerte' : /window/.test(k) ? 'Fenêtre de récidive' : /recid|repeat/.test(k) ? 'Seuil de récidive' : /dispute|litige/.test(k) ? 'Délai de litige' : k;
const groupOf = (k: string) => /dispute|litige|payment|paiement/.test(k) ? 'Paiements' : /detect|mask|alert|recid|window|repeat/.test(k) ? 'Détection de contacts' : 'Plateforme';
const display = (s: Setting) => /window/.test(s.key) ? `${s.value} jours` : /dispute|litige/.test(s.key) ? `${s.value} h` : s.value.replace('.', ',');
const settingStyle = (key: string) => /mask/.test(key)
  ? { icon: Shield, color: 'bg-navy' }
  : /dispute|litige|payment|paiement/.test(key)
    ? { icon: Clock, color: 'bg-leaf' }
    : { icon: Bell, color: 'bg-brand' };
export function AdminSettingsPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => Api.settings() });
  const [edit, setEdit] = useState<string>(); const [val, setVal] = useState('');
  const m = useMutation({ mutationFn: (s: Setting) => Api.updateSetting(s), onSuccess: async () => { setEdit(undefined); await qc.invalidateQueries({ queryKey: ['admin', 'settings'] }); } });
  const groups = ['Détection de contacts', 'Paiements', 'Plateforme'].map((g) => [g, (q.data?.data ?? []).filter((s) => groupOf(s.key) === g)] as const).filter(([, l]) => l.length);
  return (
    <Screen title="Paramètres" nav>
      {q.isLoading ? <Loading /> : groups.map(([g, list]) => (
        <section key={g} className="mb-2"><h2 className="mb-2 px-1 text-[12px] font-medium uppercase tracking-wide text-muted">{g}</h2>
          <ul className="card !p-0">{list.map((s) => (
            <li key={s.key} className="border-b border-line last:border-0">
              {edit === s.key ? (
                <form className="flex items-center gap-2 p-3" onSubmit={(e) => { e.preventDefault(); m.mutate({ key: s.key, value: val.replace(',', '.').trim() }); }}>
                  <label className="sr-only" htmlFor="sv">{labelOf(s.key)}</label><input id="sv" autoFocus value={val} onChange={(e) => setVal(e.target.value)} className="input !h-11 flex-1" inputMode="decimal" />
                  <button className="btn-primary !h-11 !w-auto px-4 !text-[15px]" disabled={m.isPending}>OK</button>
                </form>
              ) : (() => {
                const { icon: Icon, color } = settingStyle(s.key);
                return <button onClick={() => { setEdit(s.key); setVal(s.value); }} className="focus-ring flex min-h-[54px] w-full items-center gap-3 px-3.5 text-left">
                  <span className={`flex size-8 shrink-0 items-center justify-center rounded-[9px] text-white ${color}`}><Icon size={18} strokeWidth={1.9} aria-hidden /></span>
                  <span className="flex-1 text-[15px] font-semibold text-ink">{labelOf(s.key)}</span>
                  <span className="text-[15px] text-ink">{display(s)}</span>
                  <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
                </button>;
              })()}
            </li>))}
          </ul></section>
      ))}
      <section className="mt-2"><h2 className="mb-2 px-1 text-[12px] font-medium uppercase tracking-wide text-muted">Plateforme</h2>
        <Link to="/a/utilisateurs" className="card focus-ring flex min-h-[54px] w-full items-center gap-3 !px-3.5 !py-2.5 text-left">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-navy text-white"><List size={18} strokeWidth={1.9} aria-hidden /></span>
          <span className="flex-1 text-[15px] font-semibold text-ink">Données initiales</span>
          <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
        </Link>
      </section>
      <ErrorNote>{m.error instanceof ApiError ? m.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}

/* ---------- 38 · Journal d’audit ---------- */
const auditDate = (iso: string) => new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const auditJson = (v: unknown) => (v === null || v === undefined ? '—' : JSON.stringify(v));
export function AdminAuditLogsPage() {
  const q = useQuery({ queryKey: ['admin', 'audit'], queryFn: Api.auditLogs });
  return (
    <Screen title="Journal d’audit" nav>
      <ul className="flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : q.isError ? <ErrorNote>{(q.error as Error).message}</ErrorNote> : !q.data?.data.length ? <Empty>Aucune entrée.</Empty> : q.data.data.map((l) => (
          <li key={l.id} className="card py-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-[16px] font-bold text-navy">{l.action}</p>
                <p className="text-[13px] text-muted">{l.target ?? '—'} · admin n°{l.admin_id}</p>
              </div>
              <span className="shrink-0 text-[12px] text-muted">{auditDate(l.created_at)}</span>
            </div>
            {(l.before !== undefined && l.before !== null) || (l.after !== undefined && l.after !== null) ? (
              <div className="mt-2 rounded-field bg-panel px-3 py-2 font-mono text-[12px] text-ink">
                <p className="truncate">avant : {auditJson(l.before)}</p>
                <p className="truncate">après : {auditJson(l.after)}</p>
              </div>
            ) : null}
          </li>
        ))}
      </ul>
      <ErrorNote>{q.error instanceof ApiError ? q.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}
