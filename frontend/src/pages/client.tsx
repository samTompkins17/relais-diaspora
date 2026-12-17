import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useInfiniteQuery, useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ChevronRight, Clock, MessageCircle, Phone, Plus, Shield, Lock, Wrench } from 'lucide-react';
import { Api, ApiError } from '@/api/client';
import type { CreateRequestBody, RequestDto, RequestType } from '@/api/types';
import { useAuth } from '@/lib/auth';
import { useDraft } from '@/lib/draft';
import { fcfa, num, parseAmount, requestStatusLabel, typeLabel } from '@/lib/format';
import { Area, Avatar, Badge, BrandHeader, Button, Empty, ErrorNote, Field, FooterStack, Loading, Pills, Screen, Stepper, Tile, typeIcon, typeTone } from '@/ui';

const TYPES: { type: RequestType; sub: string }[] = [
  { type: 'course', sub: 'Marché, pharmacie, colis' }, { type: 'service', sub: 'Démarche, rendez-vous' },
  { type: 'maison', sub: 'Gardiennage, entretien' }, { type: 'construction', sub: 'Chantier par jalons' },
];
const TITLES: Record<RequestType, string> = { course: 'Nouvelle course', service: 'Nouveau service', maison: 'Nouvelle garde', construction: 'Nouveau chantier' };

function toFutureIsoDateTime(value: string): string | null {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) || date.getTime() <= Date.now() ? null : date.toISOString();
}

function toLocalDateTimeInput(date: Date): string {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

// Parcours client : rédaction d'une demande, choix d'une offre et navigation vers le suivi.
/* ---------- 2 · Accueil client ---------- */
export function HomePage() {
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery({ queryKey: ['requests', 'all'], queryFn: () => Api.requests() });
  const list = (data?.data ?? []).filter((r) => r.status === 'publiee' || r.status === 'attribuee').slice(0, 4);
  return (
    <Screen back={false} bell={false} nav className="pb-24">
      <BrandHeader />
      <p className="mt-6 px-1 text-[16px] text-muted">Bonjour</p>
      <h1 className="h1 px-1">{user?.pseudonym}</h1>
      <h2 className="mb-3 mt-6 px-1 text-[19px] font-bold text-navy">Que faut-il faire au pays ?</h2>
      <div className="grid grid-cols-2 gap-3">
        {TYPES.map(({ type, sub }) => (
          <Link key={type} to={`/demandes/nouvelle/${type}`} className="card focus-ring flex min-h-[130px] flex-col items-start gap-2 !p-4">
            <Tile icon={typeIcon[type]} tone={typeTone[type]} size={38} />
            <span className="text-[16px] font-bold text-navy">{typeLabel[type]}</span>
            <span className="text-[12px] leading-snug text-muted">{sub}</span>
          </Link>
        ))}
      </div>
      <div className="mb-3 mt-6 flex items-center justify-between px-1">
        <h2 className="text-[18px] font-bold text-navy">Mes demandes</h2>
        <Link to="/demandes" className="focus-ring rounded px-1 py-1 text-[14px] font-semibold text-brand">Tout voir</Link>
      </div>
      {isLoading ? <Loading /> : error ? <ErrorNote>{(error as Error).message}</ErrorNote> : list.length === 0 ? <Empty>Aucune demande pour l’instant. Choisissez un type ci-dessus.</Empty> : (
        <div className="flex flex-col gap-3">{list.map((r) => <RequestCard key={r.id} r={r} progress />)}</div>
      )}
      {list.some((r) => r.status === 'attribuee') && (
        <p className="mt-3 flex items-center gap-2 px-1 text-[12px] text-muted">
          <span className="badge badge-leaf">Séquestre</span>
          <span className="min-w-0">Les fonds ne sont versés qu’après votre confirmation.</span>
        </p>
      )}
      <Link to="/demandes/nouvelle/course" aria-label="Nouvelle demande" className="focus-ring fixed bottom-24 right-[max(1.25rem,calc(50%-195px))] z-10 flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-lg"><Plus size={28} /></Link>
    </Screen>
  );
}

function useOfferCount(r: RequestDto) {
  return useQuery({ queryKey: ['offers', r.id], queryFn: () => Api.offers(r.id), enabled: r.status === 'publiee' || r.status === 'attribuee', select: (d) => d.data.length });
}
export function RequestCard({ r, progress }: { r: RequestDto; progress?: boolean }) {
  const { data: count } = useOfferCount(r);
  const missions = useQuery({ queryKey: ['missions'], queryFn: () => Api.missions(), enabled: r.status === 'attribuee' || r.status === 'terminee' });
  const mission = missions.data?.data.find((m) => m.request_id === r.id);
  const to = r.status === 'publiee' ? `/demandes/${r.id}/offres` : mission ? `/missions/${mission.id}` : `/demandes/${r.id}/offres`;
  const steps = r.status === 'publiee' ? (count ? 2 : 1) : r.status === 'attribuee' ? mission?.status === 'en_cours' ? 3 : 2 : 5;
  const badge = r.status === 'publiee' && count
    ? { t: `${count} offre${count > 1 ? 's' : ''}`, tone: 'default' as const }
    : r.status === 'attribuee' && mission?.status === 'en_cours'
      ? { t: 'En cours', tone: 'sun' as const }
      : { t: requestStatusLabel[r.status], tone: r.status === 'attribuee' ? ('sun' as const) : ('default' as const) };
  const sub = (r.status === 'publiee' || r.status === 'attribuee') && count
    ? `${count} offres reçues`
    : r.status === 'publiee' ? 'publiée' : r.status === 'attribuee' ? 'fonds séquestrés' : requestStatusLabel[r.status].toLowerCase();
  return (
    <Link to={to} className="card focus-ring block">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0"><p className={`${progress ? 'text-[16px]' : 'text-[19px]'} truncate font-bold leading-tight text-ink`}>{r.title}</p>{!progress && <p className="mt-0.5 text-[14px] text-muted">{typeLabel[r.type]} · {sub}</p>}</div>
        <Badge tone={badge.tone}>{badge.t}</Badge>
      </div>
      {progress && (
        <>
          <div className="mt-3 flex gap-1.5" aria-hidden>{Array.from({ length: 5 }, (_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < steps ? 'bg-navy' : 'bg-line'}`} />)}</div>
          <p className="mt-2.5 text-[12px] text-muted">{typeLabel[r.type]} · {sub}</p>
        </>
      )}
    </Link>
  );
}

/* ---------- 27 · Mes demandes ---------- */
export function RequestsPage() {
  const [tab, setTab] = useState('cours');
  const q = useInfiniteQuery({
    queryKey: ['requests', 'all', 'pages'],
    queryFn: ({ pageParam }) => Api.requests({ page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta && last.meta.current_page < last.meta.last_page ? last.meta.current_page + 1 : undefined),
  });
  const list = (q.data?.pages.flatMap((p) => p.data) ?? []).filter((r) => (tab === 'cours' ? r.status === 'publiee' || r.status === 'attribuee' : r.status === 'terminee' || r.status === 'annulee'));
  return (
    <Screen title="Mes demandes" nav>
      <Pills value={tab} onChange={setTab} options={[{ value: 'cours', label: 'En cours' }, { value: 'finies', label: 'Terminées' }]} />
      <div className="mt-4 flex flex-col gap-3 pb-6">
        {q.isLoading ? <Loading /> : q.isError ? <ErrorNote>{(q.error as Error).message}</ErrorNote> : list.length ? list.map((r) => <RequestCard key={r.id} r={r} />) : <Empty>{tab === 'cours' ? 'Aucune demande en cours.' : 'Aucune demande terminée.'}</Empty>}
      </div>
      {q.hasNextPage && <div className="pb-6"><Button variant="secondary" onClick={() => q.fetchNextPage()} loading={q.isFetchingNextPage}>Charger plus</Button></div>}
    </Screen>
  );
}

/* ---------- 5, 24, 25, 26 · Formulaires ---------- */
const SERVICE_CATEGORIES = ['Plomberie', 'Électricité', 'Démarche administrative', 'Réparation', 'Autre'];
export function RequestFormPage() {
  const { type = 'course' } = useParams<{ type: RequestType }>();
  const t = (['course', 'service', 'maison', 'construction'].includes(type) ? type : 'course') as RequestType;
  const nav = useNavigate(); const { setDraft } = useDraft();
  const [v, setV] = useState({ title: '', location: '', deadline: '', budget: '', category: 'Plomberie', appointment: '', description: '', from: '', to: '', address: '', quote: '' });
  const [items, setItems] = useState([{ label: '', quantity: 1 }]);
  const [miles, setMiles] = useState([{ label: '', amount: '' }]);
  const [err, setErr] = useState('');
  const minDateTime = toLocalDateTimeInput(new Date());
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV({ ...v, [k]: e.target.value });

  const submit = () => {
    setErr('');
    if (!v.title.trim()) return setErr('Donnez un titre à votre demande.');
    let body: CreateRequestBody; let summary: { label: string; value: string }[]; let dItems: typeof items | undefined;
    if (t === 'course') {
      const clean = items.filter((i) => i.label.trim());
      if (!v.location.trim() || !v.deadline.trim() || !parseAmount(v.budget) || !clean.length) return setErr('Renseignez le lieu, le délai, le budget et au moins un article.');
      const deadline = toFutureIsoDateTime(v.deadline);
      if (!deadline) return setErr('Choisissez une date et une heure futures pour le délai.');
      body = { type: 'course', title: v.title.trim(), description: clean.map((i) => `${i.label} × ${i.quantity}`).join(', '), location: v.location.trim(), deadline, budget_max: parseAmount(v.budget), items: clean.map((i) => ({ label: i.label.trim(), quantity: i.quantity })) };
      summary = [{ label: 'Lieu', value: v.location }, { label: 'Délai', value: new Date(deadline).toLocaleString('fr-FR') }, { label: 'Budget max', value: fcfa(parseAmount(v.budget)) }]; dItems = clean;
    } else if (t === 'service') {
      if (!v.appointment.trim() || !v.description.trim()) return setErr('Renseignez le rendez-vous et la description.');
      const appointmentAt = toFutureIsoDateTime(v.appointment);
      if (!appointmentAt) return setErr('Choisissez une date et une heure futures pour le rendez-vous.');
      body = { type: 'service', title: v.title.trim(), description: v.description.trim(), category: v.category, appointment_at: appointmentAt, location: v.location.trim() || undefined, budget_max: parseAmount(v.budget) || undefined };
      summary = [{ label: 'Catégorie', value: v.category }, { label: 'Rendez-vous', value: new Date(appointmentAt).toLocaleString('fr-FR') }, ...(v.location ? [{ label: 'Lieu', value: v.location }] : []), ...(parseAmount(v.budget) ? [{ label: 'Budget max', value: fcfa(parseAmount(v.budget)) }] : [])];
    } else if (t === 'maison') {
      if (!v.from || !v.to || !v.address.trim()) return setErr('Renseignez la période et l’adresse.');
      if (v.to <= v.from) return setErr('La date de fin doit être postérieure à la date de début.');
      body = { type: 'maison', title: v.title.trim(), description: v.description.trim() || 'Gardiennage', start_date: v.from, end_date: v.to, address: v.address.trim(), budget_max: parseAmount(v.budget) || undefined };
      summary = [{ label: 'Période', value: `${v.from} → ${v.to}` }, { label: 'Adresse', value: 'Visible après le choix' }, ...(parseAmount(v.budget) ? [{ label: 'Budget max', value: fcfa(parseAmount(v.budget)) }] : [])];
    } else {
      const ms = miles.filter((m) => m.label.trim() && parseAmount(m.amount)).map((m) => ({ label: m.label.trim(), amount: parseAmount(m.amount) }));
      const quote = parseAmount(v.quote);
      if (!quote || !ms.length) return setErr('Renseignez le devis et au moins un jalon.');
      if (ms.reduce((s, m) => s + m.amount, 0) !== quote) return setErr(`La somme des jalons (${fcfa(ms.reduce((s, m) => s + m.amount, 0))}) doit égaler le devis (${fcfa(quote)}).`);
      body = { type: 'construction', title: v.title.trim(), description: v.description.trim() || v.title.trim(), location: v.location.trim() || undefined, quote_amount: quote, milestones: ms };
      summary = [{ label: 'Devis', value: fcfa(quote) }, ...ms.map((m, i) => ({ label: `${i + 1} · ${m.label}`, value: fcfa(m.amount) }))];
    }
    setDraft({ type: t, body, summary, items: dItems, headline: typeLabel[t], sub: v.title.trim() });
    nav('/demandes/recapitulatif');
  };

  return (
    <Screen title={TITLES[t]} footer={<Button onClick={submit}>Voir le récapitulatif</Button>}>
      <Stepper step={1} label="Détails" />
      <div className="pb-6">
        <Field label="Titre" value={v.title} onChange={set('title')} placeholder={t === 'course' ? 'Courses du marché' : t === 'service' ? 'Réparation de plomberie' : t === 'maison' ? 'Gardiennage de ma maison' : 'Mur de clôture'} />
        {t === 'course' && (<>
          <Field label="Lieu" value={v.location} onChange={set('location')} placeholder="Marché d’Adawlato, Lomé" />
          <div className="grid grid-cols-2 gap-3"><Field label="Date et heure limite" type="datetime-local" min={minDateTime} value={v.deadline} onChange={set('deadline')} /><Field label="Budget max (FCFA)" inputMode="numeric" value={v.budget} onChange={set('budget')} placeholder="15 000" /></div>
          <h2 className="mb-2 mt-5 px-1 text-[19px] font-bold text-navy">Articles</h2>
          <div className="card flex flex-col gap-3">
            {items.map((it, i) => (
              <div key={i} className="grid grid-cols-[1fr_72px] gap-3">
                <div><label className="note mb-1 block uppercase" htmlFor={`art${i}`}>Article</label><input id={`art${i}`} className="input" value={it.label} placeholder="Tomates, 1 kg" onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} /></div>
                <div><label className="note mb-1 block uppercase" htmlFor={`qte${i}`}>Qté</label><input id={`qte${i}`} className="input text-center" inputMode="numeric" value={it.quantity} onChange={(e) => setItems(items.map((x, j) => (j === i ? { ...x, quantity: Math.max(1, parseInt(e.target.value) || 1) } : x)))} /></div>
              </div>
            ))}
          </div>
          <Button variant="secondary" className="mt-3" onClick={() => setItems([...items, { label: '', quantity: 1 }])}><Plus size={20} aria-hidden />Ajouter un article</Button>
        </>)}
        {t === 'service' && (<>
          <label className="label" htmlFor="cat">Catégorie</label>
          <div className="card flex items-center gap-3 !p-3">
            <Tile icon={Wrench} tone="leaf" />
            <div className="flex-1"><select id="cat" value={v.category} onChange={(e) => setV({ ...v, category: e.target.value })} className="w-full appearance-none bg-transparent text-[17px] font-bold text-navy focus:outline-none">{SERVICE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select><p className="text-[13px] text-muted">Catégorie du service</p></div>
            <ChevronRight size={20} className="text-muted" aria-hidden />
          </div>
          <div className="grid grid-cols-2 gap-3"><Field label="Date et heure du rendez-vous" type="datetime-local" min={minDateTime} value={v.appointment} onChange={set('appointment')} /><Field label="Budget max (FCFA)" inputMode="numeric" value={v.budget} onChange={set('budget')} placeholder="20 000" /></div>
          <Field label="Lieu" value={v.location} onChange={set('location')} placeholder="Tokoin, Lomé" />
          <Area label="Description" value={v.description} onChange={set('description')} placeholder="Fuite sous l’évier de la cuisine" />
        </>)}
        {t === 'maison' && (<>
          <div className="grid grid-cols-2 gap-3"><Field label="Du" type="date" value={v.from} onChange={set('from')} /><Field label="Au" type="date" value={v.to} onChange={set('to')} /></div>
          <Field label="Adresse" value={v.address} onChange={set('address')} placeholder="Quartier Agoè, Lomé" hint="L’adresse n’est visible que par l’intervenant que vous choisissez." icon={<Lock size={14} aria-hidden />} />
          <Field label="Budget max (FCFA)" inputMode="numeric" value={v.budget} onChange={set('budget')} placeholder="60 000" />
          <Area label="Consignes" value={v.description} onChange={set('description')} placeholder="Arroser les plantes, relever le courrier" />
        </>)}
        {t === 'construction' && (<>
          <Field label="Devis (FCFA)" inputMode="numeric" value={v.quote} onChange={(e) => setV({ ...v, quote: e.target.value ? num(parseAmount(e.target.value)) : '' })} placeholder="2 500 000" />
          <span className="label">Jalons de paiement</span>
          <div className="card flex flex-col gap-2">
            {miles.map((m, i) => (
              <div key={i} className="grid grid-cols-[1fr_120px] items-center gap-2 border-b border-line pb-2 last:border-0 last:pb-0">
                <input aria-label={`Libellé du jalon ${i + 1}`} className="input !h-10 !border-0 !px-0 !text-[16px]" value={m.label} placeholder={`${i + 1} · Fondations`} onChange={(e) => setMiles(miles.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))} />
                <input aria-label={`Montant du jalon ${i + 1}`} className="input !h-10 !border-0 !px-0 text-right !text-[16px] font-bold" inputMode="numeric" value={m.amount} placeholder="800 000" onChange={(e) => setMiles(miles.map((x, j) => (j === i ? { ...x, amount: e.target.value ? num(parseAmount(e.target.value)) : '' } : x)))} />
              </div>
            ))}
          </div>
          <Button variant="secondary" className="mt-3" onClick={() => setMiles([...miles, { label: '', amount: '' }])}><Plus size={20} aria-hidden />Ajouter un jalon</Button>
          <p className="note mt-3 px-1">Chaque jalon validé déclenche un paiement séquestré.</p>
        </>)}
        <ErrorNote>{err}</ErrorNote>
      </div>
    </Screen>
  );
}

/* ---------- 6 · Récapitulatif ---------- */
export function RecapPage() {
  const nav = useNavigate(); const qc = useQueryClient(); const { draft, setDraft } = useDraft();
  const m = useMutation({
    mutationFn: () => Api.createRequest(draft!.body as CreateRequestBody),
    onSuccess: (r) => { qc.invalidateQueries({ queryKey: ['requests'] }); setDraft(null); nav(`/demandes/${r.id}/offres`, { replace: true }); },
  });
  if (!draft) return <Screen title="Récapitulatif"><Empty>Aucune demande en cours de rédaction.</Empty><Link to="/accueil" className="btn-secondary">Retour à l’accueil</Link></Screen>;
  const I = typeIcon[draft.type];
  return (
    <Screen title="Récapitulatif" footer={<FooterStack><Button onClick={() => m.mutate()} loading={m.isPending}>Publier la demande</Button><Button variant="secondary" onClick={() => nav(-1)}>Modifier</Button></FooterStack>}>
      <Stepper step={2} label="Récapitulatif" />
      <div className="card mt-3">
        <div className="flex items-center gap-3 border-b border-dashed border-line pb-4"><Tile icon={I} tone={typeTone[draft.type]} /><div><p className="text-[19px] font-bold text-navy">{draft.headline}</p><p className="text-[14px] text-muted">{draft.sub}</p></div></div>
        {draft.summary.map((s) => <div key={s.label} className="row"><span className="text-[14px] text-muted">{s.label}</span><span className="text-right text-[16px] font-bold text-navy">{s.value}</span></div>)}
      </div>
      {draft.items && (
        <div className="card mt-3"><h2 className="mb-2 text-[19px] font-bold text-navy">Articles ({draft.items.length})</h2>
          {draft.items.map((i) => <div key={i.label} className="row"><span className="text-[16px]">{i.label}</span><span className="text-muted">× {i.quantity}</span></div>)}
        </div>
      )}
      <p className="note mt-4 flex items-center gap-2 px-1"><Shield size={16} aria-hidden />Vos coordonnées ne sont pas visibles des intervenants.</p>
      <ErrorNote>{m.error instanceof ApiError ? m.error.friendly : m.error ? 'Publication impossible.' : ''}</ErrorNote>
    </Screen>
  );
}

/* ---------- 3 / 38 · Offres reçues ---------- */
export function OffersPage() {
  const { id } = useParams(); const rid = Number(id); const nav = useNavigate(); const qc = useQueryClient();
  const req = useQuery({ queryKey: ['request', rid], queryFn: () => Api.request(rid) });
  const offers = useQuery({ queryKey: ['offers', rid], queryFn: () => Api.offers(rid), refetchInterval: 10000 });
  const cancel = useMutation({ mutationFn: () => Api.cancelRequest(rid), onSuccess: () => { qc.invalidateQueries({ queryKey: ['requests'] }); nav('/demandes', { replace: true }); } });
  const r = req.data; const list = offers.data?.data ?? [];
  const reviewsQs = useQueries({ queries: list.map((o) => ({ queryKey: ['reviews', o.intervenant_id], queryFn: () => Api.intervenantReviews(o.intervenant_id) })) });
  if (req.isLoading || offers.isLoading) return <Screen title="Offres reçues" nav><Loading /></Screen>;
  if (req.isError || offers.isError) return <Screen title="Offres reçues" nav><ErrorNote>{((req.error ?? offers.error) as Error).message}</ErrorNote></Screen>;
  if (!r) return <Screen title="Offres reçues" nav><ErrorNote>Demande introuvable.</ErrorNote></Screen>;
  if (r.status === 'attribuee' || r.status === 'terminee') return <AlreadyAssigned id={rid} />;
  if (list.length === 0) {
    return (
      <Screen title="Offres reçues" nav>
        <div className="mt-24 text-center"><h2 className="text-[22px] font-bold text-navy">Pas encore d’offre</h2><p className="mx-auto mt-3 max-w-[300px] text-[16px] leading-snug text-muted">Les intervenants n’ont pas répondu à votre demande. Vous pouvez la modifier ou l’annuler.</p></div>
        <div className="mt-10 flex flex-col gap-2.5"><Button variant="secondary" onClick={() => nav(`/demandes/nouvelle/${r.type}`)}>Modifier la demande</Button><Button variant="secondary" onClick={() => cancel.mutate()} loading={cancel.isPending}>Annuler la demande</Button></div>
      </Screen>
    );
  }
  return (
    <Screen title="Offres reçues" nav>
      <div className="card flex items-center gap-3"><Tile icon={typeIcon[r.type]} tone={typeTone[r.type]} /><div><p className="text-[18px] font-bold text-navy">{r.title}</p><p className="text-[14px] text-muted">{r.budget_max ? `Budget max ${fcfa(r.budget_max)}` : typeLabel[r.type]}{r.items?.length ? ` · ${r.items.length} articles` : ''}</p></div></div>
      <div className="mt-4 flex flex-col gap-3 pb-6">
        {list.map((o, i) => {
          const done = reviewsQs[i]?.data?.summary?.completed_missions;
          return (
            <div key={o.id} className="card">
              <div className="flex items-center gap-3">
                <Avatar name={o.intervenant_pseudonym} size={44} />
                <div className="flex-1"><p className="text-[19px] font-bold text-navy">{o.intervenant_pseudonym}</p><p className="flex items-center gap-1 text-[14px] text-leaf"><Check size={14} aria-hidden />Profil validé{done ? ` · ${done} missions` : ''}</p></div>
                <Link to={`/demandes/${rid}/offres/${o.id}`} className="badge focus-ring !px-3 !py-2">Voir son profil</Link>
              </div>
              <div className="mt-4 flex items-end justify-between"><p className="text-[26px] font-extrabold text-navy">{num(o.price)} <span className="text-[16px]">FCFA</span></p><p className="flex items-center gap-1.5 text-[15px] text-muted"><Clock size={16} aria-hidden />sous {o.estimated_delay_hours} h</p></div>
            </div>
          );
        })}
      </div>
      {r.status === 'publiee' && (
        <div className="pb-6">
          <Button variant="secondary" onClick={() => cancel.mutate()} loading={cancel.isPending}>Annuler la demande</Button>
          {cancel.isError && <div className="mt-3"><ErrorNote>{(cancel.error as Error).message}</ErrorNote></div>}
        </div>
      )}
    </Screen>
  );
}
function AlreadyAssigned({ id }: { id: number }) {
  const { data } = useQuery({ queryKey: ['missions'], queryFn: () => Api.missions() });
  const m = data?.data.find((x) => x.request_id === id);
  return <Screen title="Offre retenue" nav><p className="px-1 text-[16px] text-muted">Une offre a déjà été retenue pour cette demande.</p>{m && <Link to={`/missions/${m.id}`} className="btn-primary mt-6">Suivre la mission</Link>}</Screen>;
}

/* ---------- 59 · Profil intervenant (avant validation de l’offre) ---------- */
export function OfferProfilePage() {
  const { id, offerId } = useParams(); const nav = useNavigate(); const qc = useQueryClient();
  const offers = useQuery({ queryKey: ['offers', Number(id)], queryFn: () => Api.offers(Number(id)) });
  const offer = offers.data?.data.find((o) => o.id === Number(offerId));
  const reviews = useQuery({ queryKey: ['reviews', offer?.intervenant_id], queryFn: () => Api.intervenantReviews(offer!.intervenant_id), enabled: !!offer });
  const accept = useMutation({
    mutationFn: () => Api.acceptOffer(Number(offerId)),
    onSuccess: (r) => { qc.invalidateQueries(); nav(`/missions/${r.mission.id}/code`, { replace: true, state: { code: r.delivery_code, fresh: true } }); },
  });
  if (!offer) return <Screen title="Historique" nav>{offers.isLoading ? <Loading /> : <ErrorNote>Offre introuvable.</ErrorNote>}</Screen>;
  const list = reviews.data?.data ?? []; const s = reviews.data?.summary;
  return (
    <Screen title="Historique" nav className="pb-28">
      <div className="flex flex-col items-center">
        <span aria-hidden className="flex size-[120px] items-center justify-center rounded-full bg-panel text-[63px] font-extrabold text-navy">{offer.intervenant_pseudonym?.[0]}</span>
        <h2 className="mt-4 text-[32px] font-extrabold text-navy">{offer.intervenant_pseudonym}</h2>
        <div className="mt-3 flex gap-3">
          <Link to="/messages" aria-label="Appel audio dans l’application (disponible après le choix de l’offre)" className="flex size-11 items-center justify-center rounded-full bg-navy/10 text-navy"><Phone size={20} aria-hidden /></Link>
          <Link to="/messages" aria-label="Messages (disponibles après le choix de l’offre)" className="flex size-11 items-center justify-center rounded-full bg-navy/10 text-navy"><MessageCircle size={20} aria-hidden /></Link>
        </div>
      </div>
      <div className="card mt-5"><Stat2 k="Activité" v="Livreur" /><Stat2 k="Missions terminées" v={String(s?.completed_missions ?? list.length)} /></div>
      <h2 className="mb-2 mt-5 px-2 text-[16px] font-bold text-navy">Avis des clients</h2>
      <div className="card flex flex-col gap-3">
        {list.length === 0 && <p className="text-[14px] text-muted">Aucun avis pour l’instant.</p>}
        {list.map((r) => (
          <div key={r.id} className="border-b border-line pb-3 last:border-0 last:pb-0">
            <Stars n={r.rating} /><p className="mt-1 text-[15px] text-ink">{r.comment}</p><p className="mt-1 text-[12px] text-muted"><b>{r.author_pseudonym}</b> · {daysAgo(r.created_at)}</p>
          </div>
        ))}
      </div>
      <div className="fixed inset-x-0 bottom-[76px] z-10 mx-auto max-w-[430px] px-12"><Button onClick={() => accept.mutate()} loading={accept.isPending}>Valider l’offre</Button><ErrorNote>{accept.error instanceof ApiError ? accept.error.friendly : ''}</ErrorNote></div>
    </Screen>
  );
}
const Stat2 = ({ k, v }: { k: string; v: string }) => <div className="row"><span className="text-[16px] font-bold text-navy">{k}</span><span className="text-[16px] text-ink">{v}</span></div>;
export const Stars = ({ n }: { n: number }) => <span role="img" aria-label={`${n} étoiles sur 5`} className="text-[16px] tracking-wide text-[#ecc94b]">{'★'.repeat(n)}<span className="text-line">{'★'.repeat(5 - n)}</span></span>;
export const daysAgo = (iso: string) => { const d = Math.round((Date.now() - new Date(iso).getTime()) / 864e5); return d <= 0 ? 'Aujourd’hui' : `Il y a ${d} j`; };
