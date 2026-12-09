import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ChevronRight, ClipboardList, Search, Settings, ShieldAlert, Users } from 'lucide-react';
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
  const [img, setImg] = useState<string>(); const [reason, setReason] = useState(''); const [rejecting, setRejecting] = useState(false); const [err, setErr] = useState('');
  useEffect(() => { if (p?.document_file_id) fetchFileUrl(p.document_file_id).then(setImg).catch(() => setImg(undefined)); }, [p?.document_file_id]);
  const m = useMutation({ mutationFn: (b: { decision: 'approve' | 'reject'; reason?: string }) => Api.decideIntervenant(id, b), onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['mod'] }); nav('/r/intervenants', { replace: true }); }, onError: (e) => setErr(e instanceof ApiError ? e.friendly : 'Décision impossible.') });
  if (!p) return <Screen title="Validation">{q.isLoading ? <Loading /> : <ErrorNote>Profil introuvable.</ErrorNote>}</Screen>;
  const pending = p.status === 'en_attente';
  return (
    <Screen title="Validation du compte" footer={pending ? (
      <FooterStack>
        {rejecting ? <Button onClick={() => (reason.trim().length < 5 ? setErr('Indiquez un motif (5 caractères minimum).') : m.mutate({ decision: 'reject', reason: reason.trim() }))} loading={m.isPending}>Confirmer le rejet</Button> : <Button onClick={() => m.mutate({ decision: 'approve' })} loading={m.isPending}>Valider le compte</Button>}
        <Button variant="secondary" onClick={() => setRejecting((r) => !r)}>{rejecting ? 'Annuler' : 'Rejeter'}</Button>
      </FooterStack>) : undefined}>
      <div className="card flex items-center gap-3"><Avatar name={p.pseudonym} size={52} /><div><p className="text-[20px] font-bold text-navy">{p.pseudonym}</p><p className="text-[14px] text-muted">Activité : {specialtyLabel[p.specialty_type]}</p></div></div>
      <p className="mb-2 mt-5 px-2 text-[15px] font-bold text-navy">Pièce justificative (fictive)</p>
      <div className="card flex min-h-40 items-center justify-center !p-2">{img ? <img src={img} alt="Pièce justificative déposée" className="max-h-72 rounded-field object-contain" /> : <span className="text-[14px] text-muted">Aperçu indisponible</span>}</div>
      {!pending && p.rejection_reason && <p className="note mt-3 px-1">Motif du rejet : {p.rejection_reason}</p>}
      {rejecting && <Area label="Motif du rejet" value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} placeholder="La photo est floue. Le nom n’est pas lisible." />}
      <ErrorNote>{err}</ErrorNote>
    </Screen>
  );
}

/* ---------- 33 · Alertes ---------- */
const score = (s?: number) => (s === undefined ? '' : s.toFixed(2).replace('.', ','));
export function AlertsPage() {
  const [tab, setTab] = useState('ouverte');
  const q = useQuery({ queryKey: ['mod', 'al', tab], queryFn: () => Api.alerts(tab), refetchInterval: 15000 });
  return (
    <Screen title="Alertes" nav>
      <Pills value={tab} onChange={setTab} options={[{ value: 'ouverte', label: 'À traiter' }, { value: 'traitee', label: 'Traitées' }]} />
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : !q.data?.data.length ? <Empty>Aucune alerte.</Empty> : q.data.data.map((a) => (
          <li key={a.id}><Link to={`/r/alertes/${a.id}`} className="card focus-ring flex items-center gap-3"><Tile icon={ShieldAlert} tone="brand" size={44} /><div className="flex-1"><p className="text-[17px] font-bold text-navy">{a.type}</p><p className="text-[13px] text-muted">{[a.source?.split(' ')[0], a.score !== undefined ? `score ${score(a.score)}` : ''].filter(Boolean).join(' · ') || `Détection n° ${a.detection_log_id}`}</p></div><Badge tone={a.status === 'ouverte' ? 'sun' : 'leaf'}>{a.status === 'ouverte' ? 'À traiter' : 'Traitée'}</Badge></Link></li>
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
  return (
    <Screen title="Examiner une alerte" footer={open ? <FooterStack><Button onClick={() => m.mutate('restreindre')} loading={m.isPending}>Restreindre le compte</Button><Button variant="secondary" onClick={() => m.mutate('avertir')} disabled={m.isPending}>Avertir l’utilisateur</Button><Button variant="secondary" onClick={() => m.mutate('ignorer')} disabled={m.isPending}>Ignorer</Button></FooterStack> : undefined}>
      <div className="card"><div className="flex items-start justify-between"><p className="text-[18px] font-bold text-navy">{a.type === 'Numéro détecté' ? 'Numéro de téléphone détecté' : a.type}</p><Badge tone={open ? 'sun' : 'leaf'}>{open ? 'À traiter' : 'Traitée'}</Badge></div>
        <div className="row mt-2"><span className="text-[15px] text-muted">Source</span><span className="text-[15px] font-bold text-navy">{a.source ?? '—'}</span></div>
        <div className="row"><span className="text-[15px] text-muted">Score</span><span className="text-[15px] font-bold text-navy">{score(a.score) || '—'}</span></div></div>
      <div className="card mt-3 flex items-start gap-3"><ShieldAlert className="mt-0.5 text-brand" size={22} aria-hidden /><div><p className="text-[16px] font-bold text-navy">Message</p><p className="text-[14px] text-muted">Masqué avant diffusion.</p></div></div>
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
  return (
    <Screen title="Litiges" nav>
      <Pills value={tab} onChange={setTab} options={[{ value: 'ouvert', label: 'Ouverts' }, { value: 'tranche', label: 'Décidés' }]} />
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : !list.length ? <Empty>Aucun litige.</Empty> : list.map((d, i) => (
          <li key={d.id}><Link to={`/r/litiges/${d.id}`} className="card focus-ring flex items-center gap-3"><Tile icon={ClipboardList} size={44} /><div className="min-w-0 flex-1"><p className="text-[17px] font-bold text-navy">Mission n° {det[i]?.data?.payment.mission_id ?? '…'}</p><p className="truncate text-[13px] text-muted">{det[i]?.data ? fcfa(det[i].data!.payment.amount) : ''} · {d.reason}</p></div><Badge tone={d.status === 'ouvert' ? 'sun' : 'leaf'}>{d.status === 'ouvert' ? 'Ouvert' : 'Décidé'}</Badge></Link></li>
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
  const nFiles = (t: string) => d.files.filter((f) => f.type === t).length + (t === 'preuve_etape' ? d.files.filter((f) => f.type === 'preuve_litige').length : 0);
  const proofs: [string, string][] = [['Reçu d’achat', `${nFiles('recu_achat')} fichier${nFiles('recu_achat') > 1 ? 's' : ''}`], ['Photo de livraison', `${nFiles('preuve_etape')} fichier${nFiles('preuve_etape') > 1 ? 's' : ''}`], ['Messages du chat', `${d.messages.length} messages`]];
  return (
    <Screen title="Litige à trancher" footer={open ? <Button onClick={() => m.mutate()} loading={m.isPending} disabled={!choice}>Enregistrer la décision</Button> : undefined}>
      <div className="card"><div className="flex items-start justify-between"><p className="text-[16px] font-bold text-navy">Motif du client</p><Badge tone={open ? 'sun' : 'leaf'}>{open ? 'Ouvert' : 'Décidé'}</Badge></div><p className="mt-2 text-[15px] text-ink">{d.reason}</p></div>
      <div className="card mt-3"><p className="mb-1 text-[16px] font-bold text-navy">Preuves</p>{proofs.map(([k, v]) => <div key={k} className="row"><span className="text-[15px]">{k}</span><span className="text-[13px] text-muted">{v}</span></div>)}</div>
      <div className="card mt-3 flex items-center justify-between"><p className="text-[16px] font-bold text-navy">Paiement en séquestre</p><p className="text-[16px] font-bold text-brand">{fcfa(d.payment.amount)}</p></div>
      {open ? (
        <fieldset className="mt-4 flex flex-col gap-2.5"><legend className="sr-only">Décision</legend>
          {([['versement', 'Verser à l’intervenant'], ['remboursement', 'Rembourser le client']] as const).map(([v, l]) => (
            <button key={v} role="radio" aria-checked={choice === v} onClick={() => setChoice(v)} className={`focus-ring h-[50px] rounded-full text-[16px] font-semibold ${choice === v ? 'bg-navy text-white' : 'bg-pill text-navy'}`}>{l}</button>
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
    <Screen title="Modifier un rôle" footer={<Button onClick={() => m.mutate()} loading={m.isPending} disabled={cur === u.role}>Enregistrer</Button>}>
      <div className="card flex items-center gap-3"><Avatar name={u.pseudonym} size={44} /><div><p className="text-[18px] font-bold text-navy">{u.pseudonym}</p><p className="text-[14px] text-muted">Rôle actuel : {u.role}</p></div></div>
      <span className="label" id="nr">Nouveau rôle</span>
      <div role="radiogroup" aria-labelledby="nr" className="flex flex-col gap-2.5">
        {(Object.keys(roleLabel) as UserRole[]).map((r) => <button key={r} role="radio" aria-checked={cur === r} onClick={() => setRole(r)} className={`focus-ring flex h-14 items-center justify-between rounded-card px-4 text-[16px] font-semibold ${cur === r ? 'bg-navy text-white' : 'bg-white text-navy shadow-card'}`}>{roleLabel[r]}{cur === r && <span aria-hidden>✓</span>}</button>)}
      </div>
      <p className="note mt-4 px-1">Chaque changement de rôle est journalisé.</p>
      <ErrorNote>{m.error instanceof ApiError ? m.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}

/* ---------- 36 · Paramètres ---------- */
const labelOf = (k: string) => /mask/.test(k) ? 'Seuil de masquage' : /alert/.test(k) ? 'Seuil d’alerte' : /window/.test(k) ? 'Fenêtre de récidive' : /recid|repeat/.test(k) ? 'Seuil de récidive' : /dispute|litige/.test(k) ? 'Délai de litige' : k;
const groupOf = (k: string) => /dispute|litige|payment|paiement/.test(k) ? 'Paiements' : /detect|mask|alert|recid|window|repeat/.test(k) ? 'Détection de contacts' : 'Plateforme';
const display = (s: Setting) => /window/.test(s.key) ? `${s.value} jours` : /dispute|litige/.test(s.key) ? `${s.value} h` : s.value.replace('.', ',');
export function AdminSettingsPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['admin', 'settings'], queryFn: () => Api.settings() });
  const [edit, setEdit] = useState<string>(); const [val, setVal] = useState('');
  const m = useMutation({ mutationFn: (s: Setting) => Api.updateSetting(s), onSuccess: async () => { setEdit(undefined); await qc.invalidateQueries({ queryKey: ['admin', 'settings'] }); } });
  const groups = ['Détection de contacts', 'Paiements', 'Plateforme'].map((g) => [g, (q.data?.data ?? []).filter((s) => groupOf(s.key) === g)] as const).filter(([, l]) => l.length);
  return (
    <Screen title="Paramètres" nav>
      {q.isLoading ? <Loading /> : groups.map(([g, list]) => (
        <section key={g} className="mb-5"><h2 className="mb-2 px-2 text-[14px] font-bold text-navy">{g}</h2>
          <ul className="card !p-0">{list.map((s) => (
            <li key={s.key} className="border-b border-line last:border-0">
              {edit === s.key ? (
                <form className="flex items-center gap-2 p-3" onSubmit={(e) => { e.preventDefault(); m.mutate({ key: s.key, value: val.replace(',', '.').trim() }); }}>
                  <label className="sr-only" htmlFor="sv">{labelOf(s.key)}</label><input id="sv" autoFocus value={val} onChange={(e) => setVal(e.target.value)} className="input !h-11 flex-1" inputMode="decimal" />
                  <button className="btn-primary !h-11 !w-auto px-4 !text-[15px]" disabled={m.isPending}>OK</button>
                </form>
              ) : <button onClick={() => { setEdit(s.key); setVal(s.value); }} className="focus-ring flex min-h-14 w-full items-center justify-between px-4 text-left"><span className="text-[16px]">{labelOf(s.key)}</span><span className="text-[16px] font-bold text-navy">{display(s)}</span></button>}
            </li>))}
          </ul></section>
      ))}
      <section><h2 className="mb-2 px-2 text-[14px] font-bold text-navy">Plateforme</h2><div className="card flex items-center justify-between"><span className="text-[16px]">Données initiales</span><Badge tone="leaf">Acceptées</Badge></div></section>
      <ErrorNote>{m.error instanceof ApiError ? m.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}
