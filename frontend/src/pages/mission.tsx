import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Check, ChevronRight, Hourglass, MessageCircle, ShieldCheck, Lock, Camera } from 'lucide-react';
import { Api, ApiError } from '@/api/client';
import type { MissionDetail } from '@/api/types';
import { fcfa, hoursLeft, timeAgo } from '@/lib/format';
import { Area, Avatar, Badge, Button, ErrorNote, FooterStack, Loading, OtpBoxes, Screen, Warn } from '@/ui';
import { Stars } from '@/pages/client';

export function useMission(id: number) {
  const m = useQuery({ queryKey: ['mission', id], queryFn: () => Api.mission(id), refetchInterval: 8000 });
  const r = useQuery({ queryKey: ['request', m.data?.request_id], queryFn: () => Api.request(m.data!.request_id), enabled: !!m.data });
  return { mission: m.data, request: r.data, isLoading: m.isLoading, error: m.error as Error | null };
}
const refRD = (id?: number, ref?: string | null) => ref ?? `RD-${String(id ?? 0).padStart(6, '0')}`;
const Circle = ({ tone = 'navy', children }: { tone?: 'navy' | 'brand' | 'leaf'; children: React.ReactNode }) => (
  <span className={`mx-auto flex size-[72px] items-center justify-center rounded-full text-white ${tone === 'navy' ? 'bg-navy' : tone === 'brand' ? 'bg-brand' : 'bg-leaf'}`}>{children}</span>
);
const InfoCard = ({ rows }: { rows: [string, React.ReactNode][] }) => <div className="card">{rows.map(([k, v]) => <div key={k} className="row"><span className="text-[15px] text-muted">{k}</span><span className="text-[15px] font-bold text-navy">{v}</span></div>)}</div>;
const Funds = ({ label = 'Fonds en séquestre', amount, badge }: { label?: string; amount: number; badge?: boolean }) => (
  <div className="flex items-center justify-between rounded-card bg-navy px-5 py-4 text-white">
    <div><p className="text-[13px] text-white/80">{label}</p><p className="text-[36px] font-extrabold leading-tight">{fcfa(amount)}</p></div>
    {badge && <span className="badge badge-leaf"><ShieldCheck size={14} aria-hidden />Protégés</span>}
  </div>
);

/* ---------- Répartiteur : suivi, versement, litige ---------- */
export function MissionPage() {
  const id = Number(useParams().id);
  const { mission, request, isLoading, error } = useMission(id);
  if (isLoading) return <Screen title="Mission en cours" nav><Loading /></Screen>;
  if (!mission) return <Screen title="Mission" nav><ErrorNote>{error?.message ?? 'Mission introuvable.'}</ErrorNote></Screen>;
  const p = mission.payment;
  if (!p || p.status === 'initie' || p.status === 'attente_fonds') return <Navigate to={`/missions/${id}/paiement`} replace />;
  if (p.status === 'echec') return <Navigate to={`/missions/${id}/paiement/echec`} replace />;
  if (p.status === 'litige') return <DisputeOngoing mission={mission} title={request?.title} />;
  if (p.status === 'versement_envoye' || p.status === 'attente_confirmation') return <PayoutInProgress mission={mission} />;
  if (p.status === 'cloture' || p.status === 'rembourse') return <Navigate to={`/missions/${id}/recu`} replace />;
  return <Tracking mission={mission} />;
}

/* ---------- 4 · Suivi de mission ---------- */
function Tracking({ mission }: { mission: MissionDetail }) {
  const has = (s: string) => mission.steps.some((x) => x.step === s);
  const step = (s: string) => mission.steps.find((x) => x.step === s);
  const delivered = mission.status === 'livree';
  const items = [
    { label: 'Preuve déposée', done: has('preuve_deposee'), sub: step('preuve_deposee') ? `${step('preuve_deposee')!.note ?? 'Preuve ajoutée'} ${timeAgo(step('preuve_deposee')!.created_at)}` : 'En attente de l’intervenant' },
    { label: 'En route', done: has('en_route'), sub: step('en_route') ? timeAgo(step('en_route')!.created_at) : '' },
    { label: 'Livraison', done: delivered, sub: delivered ? 'Livrée avec le code de remise' : 'En cours' },
    { label: 'Confirmation de réception', done: false, sub: '' },
  ];
  const cur = items.findIndex((i) => !i.done);
  const name = mission.counterpart.pseudonym;
  return (
    <Screen title="Mission en cours" footer={
      delivered ? <FooterStack><Link to={`/missions/${mission.id}/reception`} className="btn-primary">Confirmer la réception</Link><Link to={`/missions/${mission.id}/chat`} className="btn-link">Écrire à {name}</Link></FooterStack>
        : <Link to={`/missions/${mission.id}/chat`} className="btn-primary"><MessageCircle size={20} aria-hidden />Écrire à {name}</Link>}>
      <Funds amount={mission.payment!.amount} badge />
      <ol className="card mt-4 !p-5" aria-label="Étapes de la mission">
        {items.map((it, i) => (
          <li key={it.label} className="relative flex gap-3 pb-5 last:pb-0">
            {i < items.length - 1 && <span aria-hidden className="absolute left-[11px] top-7 h-[calc(100%-1.5rem)] w-0.5 bg-line" />}
            <span aria-hidden className={`z-[1] flex size-6 shrink-0 items-center justify-center rounded-full ${it.done ? 'bg-leaf text-white' : i === cur ? 'border-[3px] border-brand bg-white' : 'border-2 border-line bg-white'}`}>
              {it.done ? <Check size={14} strokeWidth={3} /> : i === cur ? <span className="size-2 rounded-full bg-brand" /> : null}
            </span>
            <div><p className={`text-[17px] ${i === cur ? 'font-bold text-navy' : it.done ? 'text-ink' : 'text-muted'}`}>{it.label}</p>{it.sub && <p className="text-[13px] text-muted">{it.sub}</p>}</div>
          </li>
        ))}
      </ol>
      <Link to={`/missions/${mission.id}/code`} className="card focus-ring mt-4 flex items-center justify-between gap-3">
        <div><p className="text-[16px] font-bold text-navy">Code de remise</p><p className="mt-0.5 text-[13px] leading-snug text-muted">Donnez-le à {name} seulement à la remise. Code perdu ? Générez-en un nouveau.</p></div>
        <ChevronRight className="shrink-0 text-muted" aria-hidden />
      </Link>
    </Screen>
  );
}

/* ---------- 41 · Code de remise ---------- */
export function DeliveryCodePage() {
  const id = Number(useParams().id); const nav = useNavigate();
  const { state } = useLocation() as { state?: { code?: string; fresh?: boolean } };
  const [code, setCode] = useState(state?.code);
  const { mission } = useMission(id);
  const regen = useMutation({ mutationFn: () => Api.regenerateCode(id), onSuccess: (r) => setCode(r.delivery_code) });
  const fresh = state?.fresh || !!code;
  const next = () => nav(mission?.payment ? `/missions/${id}` : `/missions/${id}/paiement`, { replace: true });
  return (
    <Screen title={state?.fresh ? 'Offre acceptée' : 'Code de remise'} back={!state?.fresh} footer={<Button onClick={next}>{state?.fresh ? 'J’ai noté le code' : 'Retour à la mission'}</Button>}>
      <div role="status" className="rounded-card bg-navy-soft px-4 py-5 text-center text-white">
        <p className="text-[13px] text-white/80">Votre code de remise</p>
        <p className="mt-1 text-[44px] font-extrabold tracking-[0.12em]" aria-label={code ? code.split('').join(' ') : 'Code masqué'}>{code ? `${code.slice(0, 3)} ${code.slice(3)}` : '••• •••'}</p>
      </div>
      {fresh ? <div className="mt-4"><Warn>Ce code ne s’affichera plus. Notez-le maintenant et donnez-le à {mission?.counterpart.pseudonym ?? 'l’intervenant'} seulement à la remise.</Warn></div>
        : <p className="mt-4 px-1 text-[15px] text-muted">Pour votre sécurité, le code n’est affiché qu’une seule fois.</p>}
      <button onClick={() => regen.mutate()} disabled={regen.isPending} className="focus-ring mx-auto mt-6 flex min-h-11 items-center px-2 text-[16px] font-bold text-brand">Code perdu ? Générer un nouveau code</button>
      <p className="note px-2">Le nouveau code remplace l’ancien, qui ne fonctionne plus.</p>
      <ErrorNote>{regen.error instanceof ApiError ? regen.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}

/* ---------- 7 · Paiement sécurisé ---------- */
const keyFor = (mid: number) => `rd_idem_${mid}`;
export function PaymentPage() {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const { mission, request } = useMission(id);
  const [paymentId, setPaymentId] = useState<number>();
  const [code, setCode] = useState(''); const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const started = useRef(false);
  const demo = import.meta.env.VITE_DEMO_OTP as string | undefined;
  const offer = useQuery({ queryKey: ['offers', mission?.request_id], queryFn: () => Api.offers(mission!.request_id), enabled: !!mission });
  const my = offer.data?.data.find((o) => o.id === mission?.offer_id);

  useEffect(() => {
    if (!mission || started.current) return; started.current = true;
    if (mission.payment && !['initie', 'attente_fonds'].includes(mission.payment.status) && mission.payment.status !== 'echec') return void nav(`/missions/${id}`, { replace: true });
    let key = sessionStorage.getItem(keyFor(id)); if (!key) { key = crypto.randomUUID(); sessionStorage.setItem(keyFor(id), key); }
    Api.createPayment(id, null, key).then((p) => setPaymentId(p.id)).catch((e) => setErr(e instanceof ApiError ? e.friendly : 'Impossible de préparer le paiement.'));
  }, [mission, id, nav]);

  const pay = async () => {
    if (!paymentId) return; setBusy(true); setErr('');
    try {
      await Api.verifyPaymentOtp(paymentId, code);
      for (let i = 0; i < 30; i++) {
        const p = await Api.payment(paymentId);
        if (p.status === 'sequestre') { sessionStorage.removeItem(keyFor(id)); await qc.invalidateQueries(); return void nav(`/missions/${id}`, { replace: true }); }
        if (p.status === 'echec') { sessionStorage.removeItem(keyFor(id)); return void nav(`/missions/${id}/paiement/echec`, { replace: true }); }
        await new Promise((r) => setTimeout(r, 1000));
      }
      setErr('La confirmation du paiement prend plus de temps que prévu. Vous pouvez quitter cet écran : le suivi se mettra à jour.');
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) { setErr('Code incorrect. Vérifiez-le et réessayez.'); setCode(''); }
      else setErr(e instanceof ApiError ? e.friendly : 'Paiement impossible.');
    } finally { setBusy(false); }
  };
  const name = mission?.counterpart.pseudonym ?? '';
  const amount = mission?.payment?.amount ?? my?.price ?? 0;
  return (
    <Screen title="Paiement sécurisé" footer={<Button onClick={pay} loading={busy} disabled={code.length < 6 || !paymentId}>Payer {amount ? fcfa(amount) : ''}</Button>}>
      <div className="px-1"><div className="flex gap-1.5">{[0, 1, 2].map((i) => <span key={i} className="h-1 flex-1 rounded-full bg-navy" />)}</div><p className="note mt-1.5">Étape 3 sur 3 · Paiement</p></div>
      <div className="mt-3 flex items-center gap-3 rounded-card bg-navy px-4 py-4 text-white">
        <Avatar name={name} size={40} />
        <div><p className="text-[14px] text-white/85">À payer à {name}{my ? ` · sous ${my.estimated_delay_hours} h` : ''}</p><p className="text-[30px] font-extrabold leading-tight">{amount ? fcfa(amount) : '…'}</p></div>
      </div>
      <div className="card mt-3 flex items-center gap-3 !p-3.5"><span className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-leaf text-white"><ShieldCheck size={20} aria-hidden /></span><p className="text-[15px] leading-snug text-ink">Fonds gardés en séquestre, versés à {name} après la livraison confirmée.</p></div>
      <span className="label !mt-5">Code de confirmation</span>
      <OtpBoxes value={code} onChange={(v) => { setCode(v); setErr(''); }} />
      {demo && <p className="note mt-2 px-1">Démo : aucun SMS réel. Code : {demo}</p>}
      <button className="focus-ring mt-4 min-h-11 px-1 text-[15px] font-bold text-navy underline" onClick={() => setErr('Un nouveau code a été envoyé (simulation).')}>Renvoyer le code</button>
      <ErrorNote>{err}</ErrorNote>
      {request && <p className="sr-only">Mission : {request.title}</p>}
    </Screen>
  );
}

/* ---------- 37 · Paiement échoué ---------- */
export function PaymentFailedPage() {
  const id = Number(useParams().id); const nav = useNavigate();
  return (
    <Screen title="Paiement" footer={<FooterStack><Button onClick={() => { sessionStorage.removeItem(keyFor(id)); nav(`/missions/${id}/paiement`, { replace: true }); }}>Réessayer le paiement</Button><Button variant="secondary" onClick={() => nav(`/missions/${id}`)}>Retour à la mission</Button></FooterStack>}>
      <div className="mt-20 text-center"><Circle tone="brand"><AlertTriangle size={36} aria-hidden /></Circle>
        <h2 className="mt-6 text-[20px] font-bold text-navy">Le paiement n’a pas abouti</h2>
        <p className="mx-auto mt-2 max-w-[290px] text-[16px] leading-snug text-muted">Vos fonds n’ont pas été séquestrés. Vous pouvez réessayer, sans risque de double paiement.</p></div>
    </Screen>
  );
}

/* ---------- 40 · Réception / 46 · Délai dépassé ---------- */
export function ReceptionPage() {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const { mission, request } = useMission(id);
  const confirm = useMutation({ mutationFn: () => Api.confirmClient(mission!.payment!.id), onSuccess: async () => { await qc.invalidateQueries(); nav(`/missions/${id}`, { replace: true }); } });
  if (!mission?.payment) return <Screen title="Réception"><Loading /></Screen>;
  const p = mission.payment; const h = hoursLeft(p.confirmation_deadline_at) ?? 72; const late = h <= 0;
  const title = `${request?.title ?? 'Mission'}${request?.location ? `, ${request.location.split(',').pop()?.trim()}` : ''}`;
  return (
    <Screen title="Réception" footer={<FooterStack><Button onClick={() => confirm.mutate()} loading={confirm.isPending}>Confirmer la réception</Button>{!late && <Button variant="danger" onClick={() => nav(`/missions/${id}/litige`)}>Ouvrir un litige</Button>}</FooterStack>}>
      {late && <div className="mb-3"><Warn>Le délai de 72 h est dépassé : vous ne pouvez plus ouvrir de litige.</Warn></div>}
      <div className="card"><div className="flex items-start justify-between"><div><p className="text-[16px] font-bold text-navy">{title}</p><p className="text-[13px] text-muted">{late ? 'Livrée il y a plus de 3 jours' : 'Livraison validée avec le code de remise'}</p></div><Badge tone="leaf">Livrée</Badge></div>
        <div className="row mt-3 !border-t !border-b-0"><span className="text-[15px] text-muted">{late ? 'Fonds en séquestre' : 'Délai pour ouvrir un litige'}</span><span className="text-[15px] font-bold text-brand">{late ? fcfa(p.amount) : `${h} h`}</span></div></div>
      {!late && <div className="mt-4"><Funds amount={p.amount} /></div>}
      <p className="note mt-4 px-1">{late ? 'Sans votre confirmation, le paiement reste en attente. Il n’y a aucun versement automatique. Confirmez la réception pour que l’intervenant reçoive son paiement.' : `Tout est conforme ? Confirmez la réception pour que ${mission.counterpart.pseudonym} reçoive son paiement. Sans action de votre part, le paiement reste en attente : il n’y a aucun versement automatique.`}</p>
      <ErrorNote>{confirm.error instanceof ApiError ? confirm.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}

/* ---------- 16 · Ouvrir un litige (client) et dépôt de preuves ---------- */
export function OpenDisputePage({ who = 'client' }: { who?: 'client' | 'intervenant' }) {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const { mission } = useMission(id);
  const [reason, setReason] = useState(''); const [fileIds, setFileIds] = useState<number[]>([]); const [err, setErr] = useState(''); const [up, setUp] = useState(false);
  const m = useMutation({ mutationFn: () => Api.openDispute(mission!.payment!.id, { reason: reason.trim(), file_ids: fileIds }), onSuccess: async () => { await qc.invalidateQueries(); nav(who === 'client' ? `/missions/${id}` : `/i/missions/${id}/versement`, { replace: true }); } });
  const addFile = async (f?: File) => { if (!f) return; setUp(true); try { const o = await Api.uploadFile(f, 'preuve_litige'); setFileIds((x) => [...x, o.id]); } catch (e) { setErr(e instanceof ApiError ? e.friendly : 'Envoi du fichier impossible.'); } finally { setUp(false); } };
  return (
    <Screen title="Ouvrir un litige" footer={<Button onClick={() => (reason.trim().length < 10 ? setErr('Expliquez le problème en quelques mots (10 caractères minimum).') : m.mutate())} loading={m.isPending}>Envoyer le litige</Button>}>
      <p className="px-1 text-[15px] text-muted">Un responsable examinera les preuves de la mission, les messages et le paiement bloqué, puis décidera du versement ou du remboursement.</p>
      <Area label="Motif du litige" value={reason} onChange={(e) => { setReason(e.target.value); setErr(''); }} placeholder="L’huile livrée n’est pas la marque demandée." />
      <label className="btn-secondary mt-4 cursor-pointer"><Camera size={20} aria-hidden />{up ? 'Envoi…' : fileIds.length ? `${fileIds.length} photo(s) ajoutée(s) · en ajouter` : 'Ajouter une photo (facultatif)'}<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" onChange={(e) => addFile(e.target.files?.[0])} /></label>
      <ErrorNote>{err || (m.error instanceof ApiError ? m.error.friendly : '')}</ErrorNote>
    </Screen>
  );
}

/* ---------- 45 · Litige en cours ---------- */
function DisputeOngoing({ mission }: { mission: MissionDetail; title?: string }) {
  const { request } = useMission(mission.id);
  return (
    <Screen title="Litige en cours" footer={<Link to={`/missions/${mission.id}/chat`} className="btn-secondary">Voir les messages</Link>}>
      <div className="mt-4 text-center"><Circle><Hourglass size={34} aria-hidden /></Circle><h2 className="mt-5 text-[22px] font-bold text-navy">En attente de décision</h2>
        <p className="mx-auto mt-2 max-w-[300px] text-[15px] leading-snug text-muted">Un litige a été ouvert. Un responsable examine les preuves de la mission et décidera du versement ou du remboursement.</p></div>
      <div className="card mt-6"><div className="row"><span className="text-[15px] text-muted">Mission</span><span className="text-[15px] font-bold text-navy">{request?.title}</span></div><div className="row"><span className="text-[15px] text-muted">Montant bloqué</span><span className="text-[15px] font-bold text-navy">{fcfa(mission.payment!.amount)}</span></div><div className="row"><span className="text-[15px] text-muted">Statut</span><Badge tone="sun">Litige</Badge></div></div>
      <p className="note mt-4 px-1">Vous serez prévenu dès que la décision est enregistrée.</p>
    </Screen>
  );
}

/* ---------- 42 · Versement en cours ---------- */
function PayoutInProgress({ mission }: { mission: MissionDetail }) {
  const p = mission.payment!; const nav = useNavigate();
  return (
    <Screen title="Versement en cours" footer={<Button variant="secondary" disabled>Voir la mission clôturée</Button>}>
      <div className="mt-4 text-center"><Circle tone="leaf"><Check size={34} aria-hidden /></Circle><h2 className="mt-5 text-[22px] font-bold text-navy">Versement envoyé à {mission.counterpart.pseudonym}</h2>
        <p className="mx-auto mt-2 max-w-[300px] text-[15px] leading-snug text-muted">La mission sera clôturée dès que {mission.counterpart.pseudonym} confirmera avoir reçu {fcfa(p.amount)}. Votre reçu sera alors disponible.</p></div>
      <div className="mt-6"><InfoCard rows={[['Référence', refRD(p.id, p.provider_reference)], ['Statut', <Badge key="s" tone="sun">En attente de confirmation</Badge>]]} /></div>
      <button className="sr-only" onClick={() => nav(0)}>Actualiser</button>
    </Screen>
  );
}

/* ---------- 17 · Reçu de clôture ---------- */
export function ReceiptPage() {
  const id = Number(useParams().id);
  const { mission, request } = useMission(id);
  const rc = useQuery({ queryKey: ['receipt', mission?.payment?.id], queryFn: () => Api.receipt(mission!.payment!.id), enabled: !!mission?.payment });
  if (!mission || rc.isLoading) return <Screen title="Reçu"><Loading /></Screen>;
  const p = mission.payment!; const refund = p.status === 'rembourse';
  return (
    <Screen title="Reçu" footer={<FooterStack><Button variant="secondary" className="no-print" onClick={() => window.print()}>Télécharger le reçu (PDF)</Button>{!refund && <Link to={`/missions/${id}/avis`} className="btn-primary no-print">Laisser un avis</Link>}</FooterStack>}>
      <div className="text-center"><Circle tone="leaf"><Check size={36} aria-hidden /></Circle><h2 className="mt-4 text-[22px] font-bold text-navy">{refund ? 'Paiement remboursé' : 'Mission clôturée'}</h2>
        <p className="mt-1 text-[40px] font-extrabold leading-tight text-navy">{p.amount.toLocaleString('fr-FR').replace(/\u202f/g, '\u00a0')} <span className="text-[18px]">FCFA</span></p></div>
      <div className="mt-5"><InfoCard rows={[['Mission', request?.title ?? '—'], ['Intervenant', mission.counterpart.pseudonym], ['Référence', rc.data?.reference ?? refRD(p.id, p.provider_reference)]]} /></div>
    </Screen>
  );
}

/* ---------- 18 · Avis ---------- */
export function ReviewPage() {
  const id = Number(useParams().id); const nav = useNavigate(); const qc = useQueryClient();
  const { mission, request } = useMission(id);
  const [rating, setRating] = useState(0); const [comment, setComment] = useState('');
  const m = useMutation({ mutationFn: () => Api.review(id, { rating, comment: comment.trim() || undefined }), onSuccess: async () => { await qc.invalidateQueries(); nav('/demandes', { replace: true }); } });
  return (
    <Screen title="Votre avis" footer={<Button onClick={() => m.mutate()} loading={m.isPending} disabled={!rating}>Publier l’avis</Button>}>
      <div className="card flex items-center gap-3"><Avatar name={mission?.counterpart.pseudonym} size={44} /><div><p className="text-[18px] font-bold text-navy">{mission?.counterpart.pseudonym}</p><p className="text-[14px] text-muted">{request?.title}{request?.location ? `, ${request.location.split(',').pop()?.trim()}` : ''}</p></div></div>
      <p className="mt-8 text-center text-[16px] font-bold text-navy" id="note-label">Votre note</p>
      <div role="radiogroup" aria-labelledby="note-label" className="mt-3 flex justify-center gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} role="radio" aria-checked={rating === n} aria-label={`${n} étoile${n > 1 ? 's' : ''}`} onClick={() => setRating(n)} className={`focus-ring flex size-12 items-center justify-center rounded-full text-[34px] ${n <= rating ? 'text-[#ecc94b]' : 'text-line'}`}>★</button>
        ))}
      </div>
      {rating > 0 && <div className="mt-1 text-center"><Stars n={rating} /></div>}
      <Area label="Commentaire" value={comment} maxLength={500} onChange={(e) => setComment(e.target.value)} placeholder="Comment s’est passée la mission ?" />
      <p className="note mt-1 px-1"><Lock size={12} className="mr-1 inline" aria-hidden />Ne partagez aucun numéro ni e-mail : ils seraient masqués.</p>
      <ErrorNote>{m.error instanceof ApiError ? m.error.friendly : ''}</ErrorNote>
    </Screen>
  );
}
