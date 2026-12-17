import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LockKeyhole, MessageCircle, Mic, MicOff, PhoneOff, Volume2 } from 'lucide-react';
import { Room, RoomEvent, Track } from 'livekit-client';
import { Api, ApiError, USE_MOCK } from '@/api/client';
import { mmss } from '@/lib/format';
import { useMission } from '@/pages/mission';

// Gère la connexion LiveKit et détache ses ressources audio même si l'écran est quitté prématurément.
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
    // Évite qu'une connexion asynchrone terminée après démontage modifie l'écran.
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
