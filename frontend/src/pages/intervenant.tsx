import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Camera, Check, ChevronRight, FileUp, Home, Hourglass, Lock, Package, ShoppingCart, Wrench } from 'lucide-react';
import { Api, ApiError } from '@/api/client';
import type { Offer, RequestDto, SpecialtyType } from '@/api/types';
import { useAuth } from '@/lib/auth';
import { fcfa, num, parseAmount, specialtyLabel, typeLabel } from '@/lib/format';
import { Area, Badge, Button, Empty, ErrorNote, Field, FooterStack, Loading, OtpBoxes, Pills, Screen, Tile, Warn, typeIcon, typeTone } from '@/ui';
import { useMission } from '@/pages/mission';

const Circle = ({ tone = 'navy', size = 72, children }: { tone?: 'navy' | 'brand' | 'leaf'; size?: number; children: React.ReactNode }) => (
  <span style={{ width: size, height: size }} className={`mx-auto flex items-center justify-center rounded-full text-white ${tone === 'navy' ? 'bg-navy' : tone === 'brand' ? 'bg-brand' : 'bg-leaf'}`}>{children}</span>
);
const when = (r: RequestDto) => r.type === 'course' ? r.deadline : r.type === 'service' ? r.appointment_at : r.type === 'maison' ? `${fmtD(r.start_date)} au ${fmtD(r.end_date)}` : r.quote_amount ? `devis ${fcfa(r.quote_amount)}` : '';
const fmtD = (d?: string | null) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : '');
const sub = (r: RequestDto) => r.type === 'maison' ? `${when(r)} · adresse visible après le choix de l’offre` : [when(r), r.budget_max ? `budget max ${fcfa(r.budget_max)}` : ''].filter(Boolean).join(' · ');

/* ---------- 13 · Devenir intervenant ---------- */
export function BecomeIntervenantPage() {
  const nav = useNavigate(); const { setProfile, refresh } = useAuth();
  const [spec, setSpec] = useState<SpecialtyType>('livreur'); const [file, setFile] = useState<File>(); const [err, setErr] = useState('');
  const activities = [
    { value: 'livreur', icon: ShoppingCart },
    { value: 'prestataire', icon: Wrench },
    { value: 'gardien', icon: Home },
  ] as const;
  const m = useMutation({
    mutationFn: async () => { if (!file) throw new Error('Ajoutez votre pièce justificative.'); const f = await Api.uploadFile(file, 'piece_identite'); return Api.submitDocument({ specialty_type: spec, file_id: f.id }); },
    onSuccess: async (p) => { setProfile(p); await refresh(); nav('/i/compte', { replace: true }); },
    onError: (e) => setErr(e instanceof ApiError ? e.friendly : (e as Error).message),
  });
  return (
    <Screen title="Devenir intervenant" footer={<Button onClick={() => (file ? m.mutate() : setErr('Ajoutez votre pièce justificative (fictive).'))} loading={m.isPending}>Envoyer pour validation</Button>}>
      <span className="mb-1.5 mt-1 block text-[11px] font-bold text-ink" id="act">Votre activité</span>
      <div role="radiogroup" aria-labelledby="act" className="flex gap-2">
        {activities.map(({ value, icon: Icon }) => (
          <button key={value} type="button" role="radio" aria-checked={spec === value} onClick={() => setSpec(value)}
            className={`focus-ring flex h-[68px] flex-1 flex-col items-center justify-center gap-1 rounded-field border bg-white text-[12px] font-semibold ${spec === value ? 'border-2 border-navy text-navy' : 'border-transparent text-ink'}`}>
            <Icon size={18} strokeWidth={1.8} aria-hidden />{specialtyLabel[value]}
          </button>
        ))}
      </div>
      <p className="note mt-1 px-1">{spec === 'livreur' ? 'Livreur : courses et livraisons.' : spec === 'prestataire' ? 'Prestataire : services et chantiers.' : 'Gardien : gardiennage de maisons.'}</p>
      <span className="mb-1.5 mt-4 block text-[11px] font-bold text-ink">Pièce justificative</span>
      <label className="flex min-h-[82px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-card border-2 border-dashed border-field bg-white text-navy focus-within:ring-2 focus-within:ring-navy">
        <FileUp size={22} aria-hidden /><span className="text-[13px] font-bold">{file ? file.name : 'Ajouter un fichier'}</span><span className="text-[10px] text-muted">JPG, PNG ou PDF · 5 Mo max</span>
        <input type="file" accept="image/jpeg,image/png,application/pdf" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f && f.size > 5 * 1024 * 1024) return setErr('Fichier trop volumineux (5 Mo max).'); setFile(f); setErr(''); }} />
      </label>
      <p className="note mt-3 px-1">Le responsable valide votre compte avant vos premières offres.</p>
      <ErrorNote>{err}</ErrorNote>
    </Screen>
  );
}

/* ---------- 31 · Compte en attente / 44 · Compte rejeté ---------- */
export function AccountStatusPage() {
  const { user, profile, refresh, signOut } = useAuth(); const nav = useNavigate();
  useEffect(() => { const t = setInterval(refresh, 15000); return () => clearInterval(t); }, [refresh]);
  if (!user) return null;
  if (user.status === 'actif') return <Navigate to="/i/demandes" replace />;
  const rejected = user.status === 'rejete' || profile?.status === 'rejete';
  if (!rejected && !profile && user.status === 'en_attente') return <Navigate to="/i/inscription" replace />;
  return (
    <Screen back={!rejected} footer={<FooterStack>
      {rejected
        ? <Button onClick={() => nav('/i/inscription')}>Déposer une nouvelle pièce</Button>
        : <Button variant="secondary" onClick={() => nav('/i/inscription')}>Modifier la pièce</Button>}
      <Button variant="link" onClick={async () => { await signOut(); nav('/connexion', { replace: true }); }}>Se déconnecter</Button>
    </FooterStack>}>
      <h1 className="h1 mb-4 px-1 !text-[22px]">Votre compte</h1>
      <div className="mt-6 text-center">
        <Circle size={52} tone={rejected ? 'brand' : 'navy'}>{rejected ? <AlertTriangle size={24} aria-hidden /> : <Hourglass size={24} aria-hidden />}</Circle>
        <h2 className="mt-4 text-[18px] font-bold text-navy">{rejected ? 'Pièce refusée' : 'Validation en cours'}</h2>
        <p className="mx-auto mt-2 max-w-[310px] text-[13px] leading-snug text-muted">{rejected ? 'Un responsable n’a pas pu valider votre compte. Déposez une nouvelle pièce pour relancer la validation.' : 'Le responsable examine votre pièce justificative. Vous pourrez proposer des offres dès la validation.'}</p>
      </div>
      {!rejected && (
        <Link to="/i/inscription" className="card focus-ring mt-4 flex min-h-12 items-center gap-2.5 !py-2.5">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-[7px] bg-leaf text-white"><Check size={17} strokeWidth={2} aria-hidden /></span>
          <span className="flex-1 text-[13px] font-semibold text-ink">Pièce justificative<p className="text-[11px] font-normal text-muted">Envoyée</p></span>
          <ChevronRight size={18} className="text-muted" aria-hidden />
        </Link>
      )}
      {rejected && <><p className="mb-1.5 mt-6 px-1 text-[10px] font-medium uppercase text-muted">Motif du responsable</p><div className="card !py-3 text-[12px] text-ink">{profile?.rejection_reason ?? 'La pièce n’a pas pu être validée.'}</div></>}
    </Screen>
  );
}

/* ---------- 9 · Demandes (intervenant) ---------- */
export function IntervenantRequestsPage() {
  const [f, setF] = useState('all');
  const { data, isLoading, error } = useQuery({ queryKey: ['requests', 'open'], queryFn: () => Api.requests({ status: 'publiee' }), refetchInterval: 20000 });
  const list = (data?.data ?? []).filter((r) => f === 'all' || r.type === f);
  return (
    <Screen nav>
      <h1 className="mb-3 px-1 text-[20px] font-bold leading-tight text-navy">Demandes</h1>
      <div role="tablist" aria-label="Filtrer les demandes" className="flex gap-1.5 overflow-x-auto pb-1">
        {[{ value: 'all', label: 'Toutes' }, { value: 'course', label: 'Course' }, { value: 'service', label: 'Service' }, { value: 'maison', label: 'Maison' }].map((o) => (
          <button key={o.value} role="tab" aria-selected={f === o.value} onClick={() => setF(o.value)}
            className={`focus-ring h-8 shrink-0 rounded-full px-3.5 text-[12px] font-semibold ${f === o.value ? 'bg-navy text-white' : 'bg-pill text-ink'}`}>{o.label}</button>
        ))}
      </div>
      <ul className="mt-3 flex flex-col gap-2 pb-6">
        {isLoading ? <Loading /> : error ? <ErrorNote>{(error as Error).message}</ErrorNote> : list.length === 0 ? <Empty>Aucune demande pour ce filtre.</Empty> : list.map((r) => (
          <li key={r.id}><Link to={`/i/demandes/${r.id}`} className="card focus-ring flex items-center gap-2.5 !rounded-[14px] !px-3 !py-2.5">
            <Tile icon={typeIcon[r.type]} tone={typeTone[r.type]} size={28} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="truncate text-[12px] font-bold leading-tight text-ink">{r.title}{r.type === 'course' && r.location ? `, ${r.location.split(',').pop()?.trim()}` : ''}</p>
                <Badge>{typeLabel[r.type]}</Badge>
              </div>
              <p className="mt-1 text-[10px] leading-snug text-muted">{sub(r)}</p>
            </div>
          </Link></li>
        ))}
      </ul>
    </Screen>
  );
}

/* ---------- 48 · Proposer une offre ---------- */
export function MakeOfferPage() {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const { data: r, isLoading } = useQuery({ queryKey: ['request', id], queryFn: () => Api.request(id) });
  const [price, setPrice] = useState(''); const [delay, setDelay] = useState(''); const [err, setErr] = useState('');
  const m = useMutation({ mutationFn: () => Api.createOffer(id, { price: parseAmount(price), estimated_delay_hours: parseInt(delay, 10) }), onSuccess: () => { qc.invalidateQueries({ queryKey: ['offers'] }); nav('/i/offres', { replace: true }); } });
  if (isLoading || !r) return <Screen title="Proposer une offre"><Loading /></Screen>;
  const submit = () => {
    const p = parseAmount(price), d = parseInt(delay, 10);
    if (!p || !d || d < 1) return setErr('Indiquez un prix et un délai en heures.');
    if (r.budget_max && p > r.budget_max) return setErr(`Votre prix dépasse le budget maximum (${fcfa(r.budget_max)}).`);
    setErr(''); m.mutate();
  };
  return (
    <Screen title="Proposer une offre" footer={<Button onClick={submit} loading={m.isPending}>Envoyer l’offre</Button>}>
      <div className="card"><p className="text-[17px] font-bold text-navy">{r.title}{r.location ? `, ${r.location.split(',').pop()?.trim()}` : ''}</p><p className="mt-0.5 text-[13px] text-muted">{[when(r), r.items?.length ? `${r.items.length} articles` : '', r.budget_max ? `budget max ${fcfa(r.budget_max)}` : ''].filter(Boolean).join(' · ')}</p></div>
      <div className="card mt-3">
        <p className="mb-1 text-[16px] font-bold text-navy">Description</p><p className="text-[14px] leading-snug text-ink">{r.description}</p>
        {r.location && <div className="row mt-2 !border-t"><span className="text-[14px] text-muted">Lieu</span><span className="text-[14px] font-bold text-navy">{r.location}</span></div>}
        {(r.type === 'maison') && <div className="row"><span className="text-[14px] text-muted">Adresse</span><span className="flex items-center gap-1 text-[14px] text-muted"><Lock size={13} aria-hidden />visible après le choix de l’offre</span></div>}
      </div>
      <Field label="Votre prix (FCFA)" inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value ? num(parseAmount(e.target.value)) : '')} placeholder="12 500" />
      <Field label="Délai (heures)" inputMode="numeric" value={delay} onChange={(e) => setDelay(e.target.value.replace(/\D/g, ''))} placeholder="4" />
      <p className="note mt-4 px-1">Le client compare les offres sans voir vos coordonnées. Son paiement est placé en séquestre avant le début de la mission.</p>
      <ErrorNote>{err || (m.error instanceof ApiError ? m.error.friendly : '')}</ErrorNote>
    </Screen>
  );
}

/* ---------- 30 · Mes offres ---------- */
export function MyOffersPage() {
  const { user } = useAuth(); const [tab, setTab] = useState('wait');
  const reqs = useQuery({ queryKey: ['requests', 'open'], queryFn: () => Api.requests({ status: 'publiee' }) });
  const missions = useQuery({ queryKey: ['missions'], queryFn: () => Api.missions() });
  const rlist = reqs.data?.data ?? [];
  const oq = useQueries({ queries: rlist.map((r) => ({ queryKey: ['offers', r.id], queryFn: () => Api.offers(r.id) })) });
  const mine: { o: Offer; r: RequestDto }[] = rlist.flatMap((r, i) => (oq[i]?.data?.data ?? []).filter((o) => o.intervenant_id === user?.id).map((o) => ({ o, r })));
  const won = missions.data?.data ?? [];
  const wonReqs = useQueries({ queries: won.map((m) => ({ queryKey: ['request', m.request_id], queryFn: () => Api.request(m.request_id) })) });
  const wonOffers = useQueries({ queries: won.map((m) => ({ queryKey: ['offers', m.request_id], queryFn: () => Api.offers(m.request_id) })) });
  const rows = tab === 'wait'
    ? mine.filter((x) => x.o.status === 'proposee').map(({ o, r }) => ({ key: o.id, to: `/i/demandes/${r.id}`, title: r.title, sub: `${typeLabel[r.type]} · sous ${o.estimated_delay_hours} h`, price: o.price, tone: 'default' as const, badge: 'En attente' }))
    : tab === 'won'
      ? won.map((m, i) => { const o = wonOffers[i]?.data?.data.find((x) => x.id === m.offer_id); return { key: m.id, to: `/i/missions/${m.id}`, title: wonReqs[i]?.data?.title ?? `Mission ${m.id}`, sub: `${wonReqs[i]?.data ? typeLabel[wonReqs[i].data!.type] : 'Mission'} · sous ${o?.estimated_delay_hours ?? '—'} h`, price: o?.price ?? 0, tone: 'leaf' as const, badge: 'Retenue' }; })
      : mine.filter((x) => x.o.status === 'cloturee').map(({ o, r }) => ({ key: o.id, to: `/i/demandes/${r.id}`, title: r.title, sub: `${typeLabel[r.type]} · sous ${o.estimated_delay_hours} h`, price: o.price, tone: 'default' as const, badge: 'Non retenue' }));
  const loading = reqs.isLoading || missions.isLoading;
  return (
    <Screen title="Mes offres" nav>
      <div className="-mx-1 overflow-x-auto px-1 pb-1"><Pills value={tab} onChange={setTab} options={[{ value: 'wait', label: 'En attente' }, { value: 'won', label: 'Retenues' }, { value: 'lost', label: 'Non retenues' }]} /></div>
      <ul className="mt-4 flex flex-col gap-3 pb-6">
        {loading ? <Loading /> : rows.length === 0 ? <Empty>Aucune offre dans cette liste.</Empty> : rows.map((r) => (
          <li key={r.key}><Link to={r.to} className="card focus-ring block"><div className="flex items-start justify-between"><p className="text-[17px] font-bold text-navy">{r.title}</p><Badge tone={r.tone}>{r.badge}</Badge></div><div className="mt-1.5 flex justify-between text-[14px] text-muted"><span>{r.sub}</span><span className="font-bold text-navy">{fcfa(r.price)}</span></div></Link></li>
        ))}
      </ul>
    </Screen>
  );
}

/* ---------- Pivot des missions (intervenant) ---------- */
export function IntervenantMissionPage() {
  const id = Number(useParams().id);
  const { mission, request, isLoading } = useMission(id);
  if (isLoading || !mission) return <Screen title="Mission"><Loading /></Screen>;
  const p = mission.payment; const name = mission.counterpart.pseudonym;
  const title = `${request?.title ?? 'Mission'}${request?.location ? `, ${request.location.split(',').pop()?.trim()}` : ''}`;
  if (!p || p.status === 'initie' || p.status === 'attente_fonds' || p.status === 'echec') return <Wait title="En attente du paiement" text={`${name} doit placer ${p ? fcfa(p.amount) : 'le montant'} en séquestre avant que vous commenciez.`} mission={id} />;
  if (p.status === 'versement_envoye' || p.status === 'attente_confirmation') return <PayoutReceived id={id} />;
  if (p.status === 'cloture') return <ClosedPage id={id} />;
  if (p.status === 'litige') return <Wait title="Litige en cours" text="Un responsable examine les preuves de la mission et décidera du versement ou du remboursement." mission={id} />;
  if (p.status === 'rembourse') return <Wait title="Paiement remboursé" text={`Le litige a été tranché : ${name} a été remboursé.`} mission={id} />;
  if (mission.status === 'livree') return <Wait title="Livraison validée" text={`En attente de la confirmation de réception par ${name}. Vous serez prévenu dès le versement.`} mission={id} />;
  return <DeclareStep id={id} title={title} />;
}
function Wait({ title, text, mission }: { title: string; text: string; mission: number }) {
  return <Screen title={title} footer={<Link to={`/missions/${mission}/chat`} className="btn-secondary">Ouvrir le chat</Link>}><div className="mt-6 text-center"><Circle><Hourglass size={34} aria-hidden /></Circle><p className="mx-auto mt-5 max-w-[310px] text-[16px] leading-snug text-muted">{text}</p></div></Screen>;
}

/* ---------- 43 · Déclarer une étape ---------- */
type Step = 'preuve_deposee' | 'en_route' | 'livree';
function DeclareStep({ id, title }: { id: number; title: string }) {
  const nav = useNavigate(); const qc = useQueryClient();
  const [step, setStep] = useState<Step>('preuve_deposee'); const [file, setFile] = useState<File>(); const [note, setNote] = useState(''); const [err, setErr] = useState('');
  const m = useMutation({
    mutationFn: async () => { const fid = file ? (await Api.uploadFile(file, 'preuve_etape')).id : undefined; return Api.addStep(id, { step: step as 'preuve_deposee' | 'en_route', note: note.trim() || undefined, file_id: fid }); },
    onSuccess: async () => { await qc.invalidateQueries({ queryKey: ['mission', id] }); setNote(''); setFile(undefined); setErr(''); setStep('en_route'); },
    onError: (e) => setErr(e instanceof ApiError ? e.friendly : 'Déclaration impossible.'),
  });
  const submit = () => { if (step === 'livree') return nav(`/i/missions/${id}/code`); if (step === 'preuve_deposee' && !file) return setErr('Ajoutez une photo comme preuve.'); setErr(''); m.mutate(); };
  const labels: Record<Step, string> = { preuve_deposee: 'Preuve déposée', en_route: 'En route', livree: 'Livrée' };
  return (
    <Screen title="Déclarer une étape" footer={<Button onClick={submit} loading={m.isPending}>{step === 'livree' ? 'Valider la livraison' : 'Déclarer l’étape'}</Button>}>
      <div className="card"><p className="text-[17px] font-bold text-navy">{title}</p><p className="text-[13px] text-muted">Mission en cours</p></div>
      <span className="label" id="etape">Étape</span>
      <div role="radiogroup" aria-labelledby="etape" className="flex gap-2">
        {(Object.keys(labels) as Step[]).map((s) => <button key={s} role="radio" aria-checked={step === s} onClick={() => setStep(s)} className={`focus-ring min-h-12 flex-1 rounded-full px-2 text-[14px] font-semibold ${step === s ? 'bg-navy text-white' : 'bg-pill text-navy'}`}>{labels[s]}</button>)}
      </div>
      {step !== 'livree' && <>
        <label className="btn-secondary mt-5 cursor-pointer"><Camera size={20} aria-hidden />{file ? file.name : 'Ajouter une photo'}<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" onChange={(e) => setFile(e.target.files?.[0])} /></label>
        <Area label="Note pour le client (facultatif)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
      </>}
      <p className="note mt-4 px-1">L’heure est enregistrée automatiquement. Le client voit l’étape dans le suivi.</p>
      <ErrorNote>{err}</ErrorNote>
    </Screen>
  );
}

/* ---------- 11 / 47 · Valider la livraison ---------- */
export function DeliverCodePage() {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const { request, mission } = useMission(id);
  const [code, setCode] = useState(''); const [tries, setTries] = useState(0); const [err, setErr] = useState(''); const [locked, setLocked] = useState(false);
  const m = useMutation({
    mutationFn: () => Api.deliver(id, code),
    onSuccess: async () => { await qc.invalidateQueries(); nav(`/i/missions/${id}`, { replace: true }); },
    onError: (e) => { const n = tries + 1; setTries(n); setCode(''); setLocked(n >= 3 || (e instanceof ApiError && e.status === 429)); setErr(e instanceof ApiError && e.status === 0 ? e.message : `Code incorrect. Il vous reste ${Math.max(0, 3 - n)} essai${3 - n > 1 ? 's' : ''}. Demandez-le de nouveau au client.`); },
  });
  const title = `${request?.title ?? 'Mission'}${request?.location ? `, ${request.location.split(',').pop()?.trim()}` : ''}`;
  return (
    <Screen title="Valider la livraison" footer={<Button onClick={() => m.mutate()} loading={m.isPending} disabled={code.length < 6 || locked}>{tries > 0 && !locked ? 'Réessayer' : 'Valider le code'}</Button>}>
      <div className="card flex items-center gap-3"><Tile icon={Package} size={34} /><div><p className="text-[16px] font-bold leading-tight text-navy">{title}</p><p className="text-[13px] text-muted">Livraison déclarée</p></div></div>
      <p className="mt-6 px-1 text-[16px] leading-snug text-ink">Demandez son code de remise {mission ? `à ${mission.counterpart.pseudonym}` : 'au client'} et saisissez-le.</p>
      <span className="label">Code de remise</span>
      <OtpBoxes value={code} onChange={(v) => { setCode(v); }} invalid={!!err} />
      {err ? <div className="mt-4"><Warn tone="danger">{locked ? 'Trop d’essais. Un responsable est alerté et le client peut demander un nouveau code.' : err}</Warn><p className="note mt-3 px-1">Après 3 essais, un responsable est alerté et le client peut demander un nouveau code.</p></div> : <p className="note mt-4 px-1">Code à usage unique. Le client confirmera ensuite la réception.</p>}
    </Screen>
  );
}

/* ---------- 49 · Versement envoyé ---------- */
function PayoutReceived({ id }: { id: number }) {
  const { mission, request } = useMission(id); const nav = useNavigate(); const qc = useQueryClient();
  const ok = useMutation({ mutationFn: () => Api.confirmIntervenant(mission!.payment!.id), onSuccess: async () => { await qc.invalidateQueries(); } });
  if (!mission?.payment) return <Screen title="Versement envoyé"><Loading /></Screen>;
  const p = mission.payment;
  return (
    <Screen title="Versement envoyé" footer={<Button onClick={() => ok.mutate()} loading={ok.isPending}>J’ai reçu le versement</Button>}>
      <div className="rounded-card bg-navy px-5 py-4 text-white"><p className="text-[13px] text-white/80">Montant envoyé</p><p className="text-[36px] font-extrabold leading-tight">{fcfa(p.amount)}</p></div>
      <div className="card mt-3">{[['Mission', request?.title ?? '—'], ['Client', mission.counterpart.pseudonym], ['Référence', p.provider_reference ?? `RD-${String(p.id).padStart(6, '0')}`]].map(([k, v]) => <div key={k} className="row"><span className="text-[15px] text-muted">{k}</span><span className="text-[15px] font-bold text-navy">{v}</span></div>)}</div>
      <p className="note mt-4 px-1">Confirmez que vous avez bien reçu l’argent. La mission est clôturée une fois votre confirmation envoyée.</p>
      <Link to={`/i/missions/${id}/litige`} className="btn-link mt-4 !text-danger">Je n’ai pas reçu le versement</Link>
      <p className="note px-1 text-center">Un litige s’ouvre si le versement n’arrive pas dans les 72 h.</p>
      <ErrorNote>{ok.error instanceof ApiError ? ok.error.friendly : ''}</ErrorNote>
      <button className="sr-only" onClick={() => nav(0)}>Actualiser</button>
    </Screen>
  );
}

/* ---------- 50 · Mission clôturée (intervenant) ---------- */
function ClosedPage({ id }: { id: number }) {
  const { mission, request } = useMission(id); const p = mission?.payment;
  if (!mission || !p) return null;
  return (
    <Screen title={undefined} back={false} footer={<Link to="/i/demandes" className="btn-primary">Retour aux demandes</Link>}>
      <div className="mt-8 text-center"><Circle tone="leaf"><Check size={36} aria-hidden /></Circle><h1 className="h1 mt-5 !text-[26px]">Paiement clôturé</h1><p className="mt-1 text-[16px] text-muted">Merci d’avoir confirmé le versement.</p></div>
      <div className="card mt-6">{[['Mission', request?.title ?? '—'], ['Client', mission.counterpart.pseudonym], ['Montant reçu', fcfa(p.amount)], ['Référence', p.provider_reference ?? `RD-${String(p.id).padStart(6, '0')}`]].map(([k, v]) => <div key={k} className="row"><span className="text-[15px] text-muted">{k}</span><span className="text-[15px] font-bold text-navy">{v}</span></div>)}</div>
    </Screen>
  );
}
export { FooterStack };
