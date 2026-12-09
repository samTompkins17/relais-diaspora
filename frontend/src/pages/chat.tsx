import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { Mic, MicOff, MessageCircle, Phone, PhoneOff, Send, ShieldCheck, Volume2, LockKeyhole, AlertOctagon } from 'lucide-react';
import { Room, RoomEvent, Track } from 'livekit-client';
import { Api, ApiError, USE_MOCK } from '@/api/client';
import { useAuth } from '@/lib/auth';
import { dayShort, hhmm, mmss } from '@/lib/format';
import { Avatar, Button, ErrorNote, Loading, Empty, Screen } from '@/ui';
import { useMission } from '@/pages/mission';

const ACK = 'rd_chat_ack';
export const chatAcknowledged = () => { try { return localStorage.getItem(ACK) === '1'; } catch { return true; } };

/* ---------- 28 · Messages ---------- */
export function MessagesPage() {
  const { user } = useAuth();
  const ms = useQuery({ queryKey: ['missions'], queryFn: () => Api.missions() });
  const list = ms.data?.data ?? [];
  const msgs = useQueries({ queries: list.map((m) => ({ queryKey: ['messages', m.id], queryFn: () => Api.messages(m.id), refetchInterval: 15000 })) });
  const reqs = useQueries({ queries: list.map((m) => ({ queryKey: ['request', m.request_id], queryFn: () => Api.request(m.request_id) })) });
  const details = useQueries({ queries: list.map((m) => ({ queryKey: ['mission', m.id], queryFn: () => Api.mission(m.id) })) });
  const supportLink = USE_MOCK && (
    <li>
      <Link to="/profil/aide" className="card focus-ring flex items-center gap-3 !p-3.5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#e8eef7] text-[18px] font-bold text-navy">S</span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-bold text-navy">Support Relais</span>
          <span className="mt-0.5 block text-[13px] text-brand">Aide et sécurité</span>
          <span className="mt-1 block truncate text-[13px] text-muted">Nous avons reçu votre signalement.</span>
        </span>
        <span className="self-start text-[11px] text-muted">Lun.</span>
      </Link>
    </li>
  );
  return (
    <Screen title="Messages" nav bell={false} headerAction={<Link to="/messages/confidentialite" aria-label="Confidentialité des messages" className="focus-ring -mr-2 flex size-11 items-center justify-center rounded-full text-navy"><ShieldCheck size={24} /></Link>}>
      <section className="card mb-4 flex items-center gap-3.5">
        <LockKeyhole size={20} className="ml-1 shrink-0 text-navy" aria-hidden />
        <div className="min-w-0">
          <p className="text-[14px] font-bold text-navy">Vos coordonnées restent privées</p>
          <p className="mt-0.5 text-[13px] text-muted">Numéros, e-mails et liens sont masqués avant l’envoi.</p>
          <Link to="/messages/confidentialite" className="mt-1.5 inline-block text-[13px] font-semibold text-brand underline underline-offset-2">Comment ça marche</Link>
        </div>
      </section>
      {ms.isLoading ? <Loading /> : ms.error ? <ErrorNote>{(ms.error as Error).message}</ErrorNote> : (
        <ul className="flex flex-col gap-2.5 pb-3">
          {list.map((m, i) => {
            const last = msgs[i]?.data?.data.at(-1);
            const name = details[i]?.data?.counterpart.pseudonym;
            const unread = USE_MOCK && m.id === 601 ? 2 : 0;
            return (
              <li key={m.id}>
                <Link to={`/missions/${m.id}/chat`} className="card focus-ring flex items-center gap-3 !p-3.5">
                  <span aria-hidden className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[#e8eef7] text-[18px] font-bold text-navy">{(name?.[0] ?? '?').toUpperCase()}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-[15px] font-bold text-navy">{name ?? `Mission ${m.id}`}</span>
                      {last && <span className="shrink-0 text-[11px] text-muted">{dayShort(last.created_at)}</span>}
                    </span>
                    <span className="mt-0.5 block truncate text-[13px] font-medium text-brand">{reqs[i]?.data?.title ?? 'Mission'}</span>
                    <span className="mt-1 block truncate text-[13px] text-muted">{last ? (last.masked ? 'Message masqué' : last.content) : 'Aucun message'}</span>
                  </span>
                  {unread > 0 && <span aria-label={`${unread} messages non lus`} className="flex size-5 shrink-0 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">{unread}</span>}
                </Link>
              </li>
            );
          })}
          {supportLink}
          {list.length === 0 && !USE_MOCK && <li><Empty>Vos conversations apparaîtront ici dès qu’une mission sera lancée.</Empty></li>}
        </ul>
      )}
      <p className="mb-4 px-3 text-center text-[12px] leading-snug text-muted">Les conversations sont liées à une mission. Aucun message ne contient de coordonnées personnelles.</p>
      <span className="sr-only">{user?.pseudonym}</span>
    </Screen>
  );
}

/* ---------- 57 · Avant votre premier message ---------- */
export function ChatPrivacyPage() {
  const { id: missionId } = useParams(); const id = missionId ? Number(missionId) : null; const nav = useNavigate();
  const items = [
    { icon: LockKeyhole, t: 'Contacts masqués', d: 'Numéros, e-mails, liens et réseaux sociaux sont masqués automatiquement avant l’envoi.' },
    { icon: Phone, t: 'Appels dans l’application', d: 'L’appel audio passe par l’application, sans numéro et sans enregistrement.' },
    { icon: AlertOctagon, t: 'Tentatives répétées', d: 'Après 3 détections en 7 jours, un responsable peut restreindre votre compte.' },
  ];
  return (
    <Screen title="Ici, vos coordonnées restent privées" back={false} bell={false} nav footer={<Button onClick={() => { try { localStorage.setItem(ACK, '1'); } catch { /* ignoré */ } nav(id ? `/missions/${id}/chat` : '/messages', { replace: true }); }}>J’ai compris</Button>}>
      <p className="px-1 text-[16px] leading-snug text-muted">Avant votre premier message, voici comment la plateforme protège votre échange.</p>
      <ul className="mt-5 flex flex-col gap-3">
        {items.map(({ icon: I, t, d }) => (
          <li key={t} className="card flex gap-3.5"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e8eef7] text-navy"><I size={20} aria-hidden /></span><div><p className="text-[15px] font-bold text-navy">{t}</p><p className="mt-0.5 text-[13px] leading-snug text-muted">{d}</p></div></li>
        ))}
      </ul>
    </Screen>
  );
}

/* ---------- 8 · Chat de mission ---------- */
export function ChatPage() {
  const id = Number(useParams().id); const { user } = useAuth(); const qc = useQueryClient(); const nav = useNavigate();
  const { mission, request } = useMission(id);
  const q = useQuery({ queryKey: ['messages', id], queryFn: () => Api.messages(id), refetchInterval: 4000 });
  const [text, setText] = useState(''); const [err, setErr] = useState('');
  const end = useRef<HTMLDivElement>(null);
  const send = useMutation({
    mutationFn: (t: string) => Api.sendMessage(id, t),
    onSuccess: () => { setText(''); qc.invalidateQueries({ queryKey: ['messages', id] }); },
    onError: (e) => setErr(e instanceof ApiError ? (e.status === 429 ? 'Trop de messages. Patientez quelques instants.' : e.friendly) : 'Envoi impossible.'),
  });
  const list = q.data?.data ?? [];
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [list.length]);
  if (!chatAcknowledged()) return <Navigate to={`/missions/${id}/confidentialite`} replace />;
  const name = mission?.counterpart.pseudonym ?? '';
  const submit = (e: React.FormEvent) => { e.preventDefault(); setErr(''); if (text.trim()) send.mutate(text.trim()); };
  return (
    <div className="shell">
      <header className="flex items-center gap-3 border-b border-line bg-panel px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
        <button onClick={() => nav(-1)} aria-label="Retour" className="focus-ring flex size-11 items-center justify-center rounded-full text-navy">‹</button>
        <Avatar name={name} size={40} />
        <div className="min-w-0 flex-1"><p className="text-[17px] font-bold leading-tight text-navy">{name}</p><p className="truncate text-[13px] text-muted">{request?.title}</p></div>
        <Link to={`/missions/${id}/appel`} aria-label={`Appel audio avec ${name}`} className="focus-ring flex size-11 items-center justify-center rounded-full bg-navy/10 text-navy"><Phone size={20} aria-hidden /></Link>
      </header>
      <div className="flex-1 overflow-y-auto px-4 py-4" role="log" aria-live="polite" aria-label="Messages de la mission">
        <p className="mb-3 flex items-center justify-center gap-1.5 text-center text-[12px] text-muted"><ShieldCheck size={14} aria-hidden />Les coordonnées personnelles sont masquées automatiquement.</p>
        {q.isLoading ? <Loading /> : list.map((m) => {
          const mine = m.sender.id === user?.id;
          if (m.masked) return <p key={m.id} className="mx-auto my-3 flex max-w-[300px] items-start gap-2 rounded-field bg-sun-pale px-3 py-2.5 text-[13px] text-sun-ink"><ShieldCheck size={16} className="mt-0.5 shrink-0" aria-hidden />Message masqué : les coordonnées personnelles ne peuvent pas être échangées.</p>;
          return (
            <div key={m.id} className={`mb-2.5 flex ${mine ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[80%] rounded-[18px] px-3.5 py-2.5 text-[15px] leading-snug ${mine ? 'rounded-br-md bg-navy text-white' : 'rounded-bl-md bg-white text-ink shadow-card'}`}>
                {m.content}<span className={`mt-1 block text-right text-[11px] ${mine ? 'text-white/70' : 'text-muted'}`}>{hhmm(m.created_at)}</span>
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>
      <form onSubmit={submit} className="sticky bottom-0 border-t border-line bg-panel px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <ErrorNote>{err}</ErrorNote>
        <div className="flex items-center gap-2">
          <input aria-label="Votre message" value={text} onChange={(e) => setText(e.target.value)} placeholder="Votre message" maxLength={1000} className="input !rounded-full" />
          <button type="submit" disabled={!text.trim() || send.isPending} aria-label="Envoyer" className="focus-ring flex size-12 shrink-0 items-center justify-center rounded-full bg-brand text-white disabled:bg-brand-pale"><Send size={20} aria-hidden /></button>
        </div>
      </form>
    </div>
  );
}

/* ---------- 23 · Appel audio ---------- */
export function CallPage() {
  const id = Number(useParams().id); const nav = useNavigate();
  const { mission, request } = useMission(id);
  const [state, setState] = useState<'connexion' | 'appel' | 'erreur'>('connexion');
  const [err, setErr] = useState(''); const [secs, setSecs] = useState(0);
  const [muted, setMuted] = useState(false); const [loud, setLoud] = useState(true);
  const room = useRef<Room | null>(null); const audio = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let dead = false; const r = new Room({ adaptiveStream: false, dynacast: false }); room.current = r;
    (async () => {
      try {
        const t = await Api.callToken(id);
        if (USE_MOCK) { setState('appel'); return; }
        r.on(RoomEvent.TrackSubscribed, (track) => { if (track.kind === Track.Kind.Audio) audio.current?.appendChild(track.attach()); });
        r.on(RoomEvent.Disconnected, () => !dead && nav(-1));
        await r.connect(import.meta.env.VITE_LIVEKIT_URL ?? 'ws://localhost:7880', t.token);
        await r.localParticipant.setMicrophoneEnabled(true);
        if (!dead) setState('appel');
      } catch (e) {
        if (dead) return; setState('erreur');
        setErr(e instanceof ApiError ? e.friendly : (e as Error).name === 'NotAllowedError' ? 'Le micro est refusé. Autorisez-le dans votre navigateur (HTTPS requis).' : 'Appel impossible pour le moment.');
      }
    })();
    return () => { dead = true; r.disconnect(); };
  }, [id, nav]);
  useEffect(() => { if (state !== 'appel') return; const t = setInterval(() => setSecs((s) => s + 1), 1000); return () => clearInterval(t); }, [state]);

  const toggleMute = () => { const n = !muted; setMuted(n); room.current?.localParticipant.setMicrophoneEnabled(!n); };
  const toggleLoud = () => { const n = !loud; setLoud(n); audio.current?.querySelectorAll('audio').forEach((a) => { a.volume = n ? 1 : 0.4; }); };
  const name = mission?.counterpart.pseudonym ?? '';
  const Ctl = ({ on, label, icon: I, onClick }: { on?: boolean; label: string; icon: typeof Mic; onClick: () => void }) => (
    <button onClick={onClick} aria-pressed={on} className="focus-ring flex w-24 flex-col items-center gap-2 text-[14px] text-white"><span className={`flex size-16 items-center justify-center rounded-full ${on ? 'bg-white text-navy' : 'bg-white/15'}`}><I size={26} aria-hidden /></span>{label}</button>
  );
  return (
    <div className="shell !bg-navy text-white" style={{ background: 'linear-gradient(#1a365d, #102445)' }}>
      <div ref={audio} className="sr-only" aria-hidden />
      <p className="mx-auto mt-[max(2rem,env(safe-area-inset-top))] flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-[13px]"><LockKeyhole size={14} aria-hidden />Appel audio · non enregistré</p>
      <div className="mt-24 flex flex-col items-center text-center">
        <span aria-hidden className="flex size-[120px] items-center justify-center rounded-full bg-white/15 text-[52px] font-extrabold">{name[0]}</span>
        <h1 className="mt-6 text-[32px] font-extrabold">{name}</h1>
        <p className="mt-1 text-[16px] text-white/80">{request?.title}</p>
        <p className="mt-6 text-[22px] tabular-nums" role="timer" aria-live="off">{state === 'appel' ? mmss(secs) : state === 'connexion' ? 'Connexion…' : 'Appel interrompu'}</p>
        {state === 'erreur' && <p role="alert" className="mx-6 mt-4 rounded-field bg-white/10 px-4 py-3 text-[14px]">{err}</p>}
      </div>
      <div className="mt-auto pb-[max(2.5rem,env(safe-area-inset-bottom))]">
        <div className="flex justify-center gap-4">
          <Ctl on={muted} label="Muet" icon={muted ? MicOff : Mic} onClick={toggleMute} />
          <Ctl on={loud} label="Haut-parleur" icon={Volume2} onClick={toggleLoud} />
          <Ctl label="Message" icon={MessageCircle} onClick={() => nav(`/missions/${id}/chat`)} />
        </div>
        <button onClick={() => nav(-1)} aria-label="Raccrocher" className="focus-ring mx-auto mt-8 flex size-16 items-center justify-center rounded-full bg-danger"><PhoneOff size={28} aria-hidden /></button>
      </div>
    </div>
  );
}
