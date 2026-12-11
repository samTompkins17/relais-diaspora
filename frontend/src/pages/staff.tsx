import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Bell, Camera, Check, ChevronRight, ClipboardList, Clock, List, MessageCircle, ReceiptText, Search, Settings, Shield, ShieldAlert, ShoppingBag, Users } from 'lucide-react';
import { Api, ApiError, fetchFileUrl } from '@/api/client';
import type { Setting, UserRole } from '@/api/types';
import { fcfa, roleLabel, specialtyLabel } from '@/lib/format';
import { Area, Avatar, Badge, Button, Empty, ErrorNote, FooterStack, Loading, Pills, Screen, Tile } from '@/ui';

const Count = ({ n }: { n?: number }) => <span className="flex size-8 items-center justify-center rounded-full bg-brand text-[14px] font-bold text-white">{n ?? '–'}</span>;
const HubCard = ({ to, icon, title, sub, n }: { to: string; icon: typeof Users; title: string; sub: string; n?: number }) => (
  <Link to={to} className="card focus-ring flex items-center gap-3.5"><Tile icon={icon} size={44} /><div className="flex-1"><p className="text-[17px] font-bold text-navy">{title}</p><p className="text-[13px] text-muted">{sub}</p></div>{n !== undefined ? <Count n={n} /> : <ChevronRight className="text-muted" aria-hidden />}</Link>
);

/* ---------- 19 · Espace responsable ---------- */
export function StaffHomePage() {
  const iv = useQuery({ queryKey: ['mod', 'iv', 'en_attente'], queryFn: () => Api.modIntervenants('en_attente') });
  const al = useQuery({ queryKey: ['mod', 'al', 'ouverte'], queryFn: () => Api.alerts('ouverte') });
  const di = useQuery({ queryKey: ['disputes', 'ouvert'], queryFn: () => Api.disputes('ouvert') });
  return (
    <Screen title="Espace responsable" nav back={false}>
      <div className="flex flex-col gap-3">
        <HubCard to="/r/intervenants" icon={Users} title="Intervenants à valider" sub="Comptes en attente" n={iv.data?.data.length} />
        <HubCard to="/r/alertes" icon={AlertTriangle} title="Alertes à examiner" sub="Détection de contacts" n={al.data?.data.length} />
        <HubCard to="/r/litiges" icon={ClipboardList} title="Litiges ouverts" sub="Paiements gelés" n={di.data?.data.length} />
      </div>
    </Screen>
  );
}

/* ---------- 32 · Intervenants ---------- */
export function ModIntervenantsPage() {
  const [tab, setTab] = useState('en_attente');
  const q = useQuery({ queryKey: ['mod', 'iv', tab], queryFn: () => Api.modIntervenants(tab) });
  const badge = { en_attente: ['À valider', 'sun'], valide: ['Validé', 'leaf'], rejete: ['Rejeté', 'danger'] } as const;
  return (
    <Screen title="Intervenants" nav>
      <Pills value={tab} onChange={setTab} options={[{ value: 'en_attente', label: 'À valider' }, { value: 'valide', label: 'Validés' }, { value: 'rejete', label: 'Rejetés' }]} />
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : !q.data?.data.length ? <Empty>Aucun intervenant dans cette liste.</Empty> : q.data.data.map((p) => (
          <li key={p.user_id}><Link to={`/r/intervenants/${p.user_id}`} className="card focus-ring flex items-center gap-3"><Avatar name={p.pseudonym} size={44} /><div className="flex-1"><p className="text-[17px] font-bold text-navy">{p.pseudonym ?? `Intervenant ${p.user_id}`}</p><p className="text-[14px] text-muted">{specialtyLabel[p.specialty_type]}</p></div><Badge tone={badge[p.status][1]}>{badge[p.status][0]}</Badge></Link></li>
        ))}
      </ul>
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
  const [tab, setTab] = useState('ouverte');
  const q = useQuery({ queryKey: ['mod', 'al', tab], queryFn: () => Api.alerts(tab), refetchInterval: 15000 });
  return (
    <Screen title="Alertes" nav>
      <Pills value={tab} onChange={setTab} options={[{ value: 'ouverte', label: 'À traiter' }, { value: 'traitee', label: 'Traitées' }]} />
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : !q.data?.data.length ? <Empty>Aucune alerte.</Empty> : q.data.data.map((a) => (
          <li key={a.id}><Link to={`/r/alertes/${a.id}`} className="card focus-ring flex items-center gap-3"><Tile icon={ShieldAlert} tone="brand" size={44} /><div className="flex-1"><p className="text-[17px] font-bold text-navy">{alertTitle(a.type)}</p><p className="text-[13px] text-muted">{[alertSourceLabel(a.detection?.source) || a.source?.split(' ')[0], a.detection?.score !== undefined || a.score !== undefined ? `score ${score(a.detection?.score ?? a.score)}` : ''].filter(Boolean).join(' · ') || `Détection n° ${a.detection_log_id}`}</p></div><Badge tone={a.status === 'ouverte' ? 'sun' : 'leaf'}>{a.status === 'ouverte' ? 'À traiter' : 'Traitée'}</Badge></Link></li>
        ))}
      </ul>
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
      </div>
      <div className="card mt-3 flex items-start gap-3"><ShieldAlert className="mt-0.5 text-brand" size={22} aria-hidden /><div><p className="text-[16px] font-bold text-navy">Décision du filtre</p><p className="text-[14px] text-muted">{detectionDescription}</p></div></div>
      {!open && a.decision && <p className="note mt-3 px-1">Décision : {a.decision}</p>}
      <p className="note mt-4 px-1">La restriction d’un compte est enregistrée dans le journal.</p>
      <ErrorNote>{m.error instanceof ApiError ? m.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}

/* ---------- 34 · Litiges ---------- */
export function DisputesPage() {
  const [tab, setTab] = useState('ouvert');
  const q = useQuery({ queryKey: ['disputes', tab], queryFn: () => Api.disputes(tab) });
  const list = q.data?.data ?? [];
  const det = useQueries({ queries: list.map((d) => ({ queryKey: ['dispute', d.id], queryFn: () => Api.dispute(d.id) })) });
  const missions = useQueries({ queries: det.map((r) => ({ queryKey: ['mission', r.data?.payment.mission_id], queryFn: () => Api.mission(r.data!.payment.mission_id), enabled: !!r.data })) });
  const requests = useQueries({ queries: missions.map((r) => ({ queryKey: ['request', r.data?.request_id], queryFn: () => Api.request(r.data!.request_id), enabled: !!r.data })) });
  return (
    <Screen title="Litiges" nav>
      <Pills value={tab} onChange={setTab} options={[{ value: 'ouvert', label: 'Ouverts' }, { value: 'tranche', label: 'Décidés' }]} />
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : !list.length ? <Empty>Aucun litige.</Empty> : list.map((d, i) => (
          <li key={d.id}>
            <Link to={`/r/litiges/${d.id}`} className="card focus-ring flex items-center gap-3 py-3.5">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-[11px] bg-brand text-white"><ShoppingBag size={21} strokeWidth={1.9} aria-hidden /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[17px] font-bold text-navy">{requests[i]?.data?.title ?? 'Courses du marché'}</p>
                <p className="mt-0.5 truncate text-[13px] text-muted">{det[i]?.data ? fcfa(det[i].data!.payment.amount) : '12 500 FCFA'} · {d.reason}</p>
              </div>
              <Badge tone={d.status === 'ouvert' ? 'sun' : 'leaf'}>{d.status === 'ouvert' ? 'Ouvert' : 'Décidé'}</Badge>
              <ChevronRight size={20} className="shrink-0 text-muted" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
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
    <Screen title="Espace administrateur" nav back={false}>
      <div className="flex flex-col gap-3"><HubCard to="/a/utilisateurs" icon={Users} title="Utilisateurs" sub="Comptes et rôles" /><HubCard to="/a/parametres" icon={Settings} title="Paramètres" sub="Seuils de détection, délai de litige" /></div>
    </Screen>
  );
}

/* ---------- 35 · Utilisateurs ---------- */
export function AdminUsersPage() {
  const q = useQuery({ queryKey: ['admin', 'users'], queryFn: () => Api.adminUsers() });
  const [s, setS] = useState('');
  const list = (q.data?.data ?? []).filter((u) => u.pseudonym.toLowerCase().includes(s.toLowerCase()));
  const st = { actif: ['Actif', 'leaf'], en_attente: ['À valider', 'sun'], rejete: ['Rejeté', 'danger'], restreint: ['Restreint', 'danger'], suspendu: ['Suspendu', 'danger'] } as const;
  return (
    <Screen title="Utilisateurs" nav>
      <div className="relative"><Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden /><input aria-label="Rechercher un utilisateur" placeholder="Rechercher un utilisateur" value={s} onChange={(e) => setS(e.target.value)} className="input !pl-10" /></div>
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : !list.length ? <Empty>Aucun utilisateur.</Empty> : list.map((u) => (
          <li key={u.id}><Link to={`/a/utilisateurs/${u.id}`} className="card focus-ring flex items-center gap-3"><Avatar name={u.pseudonym} size={44} /><div className="flex-1"><p className="text-[17px] font-bold text-navy">{u.pseudonym}</p><p className="text-[14px] text-muted">{roleLabel[u.role]}</p></div><Badge tone={st[u.status][1]}>{st[u.status][0]}</Badge></Link></li>
        ))}
      </ul>
    </Screen>
  );
}

/* ---------- 22 · Modifier un rôle ---------- */
export function AdminRolePage() {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'users'], queryFn: () => Api.adminUsers() });
  const u = q.data?.data.find((x) => x.id === id);
  const [role, setRole] = useState<UserRole>();
  const m = useMutation({ mutationFn: () => Api.updateUser(id, { role }), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['admin'] }); nav('/a/utilisateurs', { replace: true }); } });
  if (!u) return <Screen title="Modifier un rôle">{q.isLoading ? <Loading /> : <ErrorNote>Utilisateur introuvable.</ErrorNote>}</Screen>;
  const cur = role ?? u.role;
  return (
    <Screen title="Modifier un rôle" footer={<Button onClick={() => m.mutate()} loading={m.isPending}>Enregistrer</Button>}>
      <div className="card flex items-center gap-3 py-3.5">
        <Avatar name={u.pseudonym} size={40} />
        <div>
          <p className="text-[17px] font-bold text-ink">{u.pseudonym}</p>
          <p className="text-[13px] text-muted">Rôle actuel : {u.role}</p>
        </div>
      </div>
      <fieldset className="mt-3">
        <legend className="mb-2 px-1 text-[13px] font-bold text-ink">Nouveau rôle</legend>
        <div role="radiogroup" className="flex flex-col gap-2.5">
          {(Object.keys(roleLabel) as UserRole[]).map((r) => (
            <button key={r} type="button" role="radio" aria-checked={cur === r} onClick={() => setRole(r)}
              className={`focus-ring flex h-12 items-center justify-between rounded-field border px-3.5 text-left text-[15px] font-semibold ${cur === r ? 'border-2 border-navy bg-white text-navy' : 'border-transparent bg-white text-ink shadow-card'}`}>
              {roleLabel[r]}{cur === r && <Check size={18} strokeWidth={2} className="text-navy" aria-hidden />}
            </button>
          ))}
        </div>
      </fieldset>
      <p className="note mt-2 px-1">Chaque changement de rôle est journalisé.</p>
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
