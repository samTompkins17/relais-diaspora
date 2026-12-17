import { useEffect, useState } from 'react';
import { useLocation, useNavigate, Link, Navigate } from 'react-router-dom';
import { Lock, ShieldCheck } from 'lucide-react';
import { Api, ApiError, USE_MOCK } from '@/api/client';
import { useAuth, homePath } from '@/lib/auth';
import { isEmail, mmss } from '@/lib/format';
import { Button, ErrorNote, Field, OtpBoxes, Screen, Segmented, FooterStack } from '@/ui';

const OTP_RESEND_COOLDOWN = 30;
const DEMO_PASSWORD = 'demo1234';
const DEMO_ACCOUNTS = [
  { label: 'Client', email: 'ama@exemple.com' },
  { label: 'Intervenant', email: 'koffi@exemple.com' },
  { label: 'Responsable', email: 'responsable@exemple.com' },
  { label: 'Administrateur', email: 'admin@exemple.com' },
] as const;

// Regroupe connexion, inscription et validation OTP pour partager les mêmes règles d'authentification.
/* ---------- 1 · Connexion ---------- */
export function LoginPage() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [email, setEmail] = useState(''); const [password, setPassword] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (user) return <Navigate to={homePath(user)} replace />;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (!isEmail(email) || !password) return setErr('Saisissez un e-mail valide et votre mot de passe.');
    setBusy(true);
    try {
      const ch = await Api.login({ email, password });
      nav('/otp', { state: { challenge: ch, mode: 'connexion' } });
    } catch (e) { setErr(e instanceof ApiError ? e.friendly : 'Connexion impossible.'); } finally { setBusy(false); }
  };
  return (
    <div className="shell overflow-hidden bg-[#07182e]">
      <section
        aria-label="Relais Diaspora"
        className="h-[56vh] min-h-[300px] max-h-[480px] flex-none bg-[#07182e] bg-cover bg-center"
        style={{ backgroundImage: 'linear-gradient(to bottom, transparent 70%, #07182e 100%), url(/login-hero.webp)', backgroundSize: '100% 100%, cover', backgroundPosition: 'center, center 50%' }}
      >
        <h1 className="sr-only">Relais Diaspora</h1>
        <p className="sr-only">Confiez vos courses et démarches au pays à un intervenant de confiance.</p>
      </section>
      <section className="relative z-10 -mt-6 flex flex-1 flex-col rounded-t-[28px] bg-panel px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4">
        <div className="mb-3 flex justify-center gap-2 text-[11px]">
          <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-navy shadow-sm"><Lock size={14} aria-hidden />Paiement séquestré</span>
          <span className="flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-navy shadow-sm"><ShieldCheck size={14} aria-hidden />Profils validés</span>
        </div>
        <Segmented value="connexion" onChange={() => nav('/inscription')} options={[{ value: 'connexion', label: 'Connexion' }, { value: 'inscription', label: 'Créer un compte' }]} />
        <form onSubmit={submit} noValidate>
        <Field label="E-mail" name="email" type="email" autoComplete="email" placeholder="vous@exemple.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Field label="Mot de passe" name="password" type="password" autoComplete="current-password" placeholder="Votre mot de passe" value={password} onChange={(e) => setPassword(e.target.value)} />
        <ErrorNote>{err}</ErrorNote>
        <Button type="submit" loading={busy} className="mt-5">Se connecter</Button>
        </form>
        <p className="mt-4 text-center text-[13px] text-muted">Pas de compte ? <Link to="/inscription" className="font-semibold text-navy underline">Créer un compte</Link></p>
        {USE_MOCK && (
          <details open className="mt-4 rounded-card border border-line bg-white px-3.5 py-3 text-[13px] text-navy">
            <summary className="cursor-pointer font-semibold">Comptes de démonstration</summary>
            <p className="mt-2 text-[12px] leading-snug text-muted">
              Mot de passe : {DEMO_PASSWORD} · Le code s’affichera à l’écran.
            </p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map(({ label, email: demoEmail }) => (
                <button key={label} type="button" className="focus-ring h-10 rounded-full bg-pill px-2 text-[12px] font-semibold text-navy hover:bg-[#d5dce8]" onClick={() => { setEmail(demoEmail); setPassword(DEMO_PASSWORD); setErr(''); }}>
                  {label}
                </button>
              ))}
            </div>
          </details>
        )}
      </section>
    </div>
  );
}

/* ---------- 39 · Création de compte ---------- */
export function RegisterPage() {
  const nav = useNavigate();
  const [role, setRole] = useState<'client' | 'intervenant'>('client');
  const [f, setF] = useState({ pseudonym: '', email: '', phone: '', password: '' });
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const up = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('');
    if (f.pseudonym.trim().length < 2) return setErr('Choisissez un pseudonyme (2 caractères minimum).');
    if (!isEmail(f.email)) return setErr('Saisissez un e-mail valide.');
    if (f.phone.replace(/\D/g, '').length < 8) return setErr('Saisissez un numéro de téléphone valide.');
    if (f.password.length < 8) return setErr('Le mot de passe doit contenir au moins 8 caractères.');
    if (!consent) return setErr('Vous devez accepter les conditions pour créer un compte.');
    setBusy(true);
    try {
      await Api.register({ ...f, pseudonym: f.pseudonym.trim(), role, consent });
      const ch = await Api.login({ email: f.email, password: f.password });
      nav('/otp', { state: { challenge: ch, mode: 'inscription' } });
    } catch (e) { setErr(e instanceof ApiError ? e.friendly : 'Création impossible.'); } finally { setBusy(false); }
  };
  return (
    <Screen title="Créer un compte" back="/connexion" footer={
      <form onSubmit={submit}>
        <Button type="submit" loading={busy}>Créer mon compte</Button>
        <p className="note mt-3 text-center">Les intervenants ajoutent ensuite une pièce justificative. · <Link to="/connexion" className="font-bold text-navy underline">J’ai déjà un compte</Link></p>
      </form>}>
      <form onSubmit={submit} noValidate id="register" className="pb-6">
        <span className="label !mt-0">Je suis</span>
        <Segmented value={role} onChange={(v) => setRole(v as 'client' | 'intervenant')} options={[{ value: 'client', label: 'Client' }, { value: 'intervenant', label: 'Intervenant' }]} />
        <Field label="Pseudonyme" name="pseudonym" placeholder="Ex. Ama" autoComplete="nickname" value={f.pseudonym} onChange={up('pseudonym')} hint="Affiché aux autres utilisateurs à la place de votre identité." />
        <Field label="E-mail" name="email" type="email" autoComplete="email" placeholder="vous@exemple.com" value={f.email} onChange={up('email')} />
        <Field label="Téléphone" name="phone" type="tel" autoComplete="tel" placeholder="+228 90 00 00 00" value={f.phone} onChange={up('phone')} hint="Jamais montré aux autres utilisateurs." />
        <Field label="Mot de passe" name="password" type="password" autoComplete="new-password" placeholder="Choisissez un mot de passe" value={f.password} onChange={up('password')} />
        <label className="mt-5 flex items-start gap-3 text-[16px] leading-snug text-ink">
          <input id="register-consent" name="consent" type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-6 shrink-0 accent-navy" />
          J’accepte les conditions d’utilisation et le traitement de mes données.
        </label>
        <ErrorNote>{err}</ErrorNote>
      </form>
    </Screen>
  );
}

/* ---------- 51 à 55 · Code OTP ---------- */
export function OtpPage() {
  const nav = useNavigate();
  const { state } = useLocation() as { state?: { challenge: { challenge_id: string; expires_at: string; otp_code?: string }; mode: 'connexion' | 'inscription' } };
  const { signIn } = useAuth();
  const [challenge, setChallenge] = useState(state?.challenge);
  const [code, setCode] = useState('');
  const [tries, setTries] = useState(0);
  const [msg, setMsg] = useState<{ kind: 'bad' | 'expired' | 'locked' | 'error'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [left, setLeft] = useState(OTP_RESEND_COOLDOWN);
  const [expired, setExpired] = useState(false);
  const mode = state?.mode ?? 'connexion';
  const demo = USE_MOCK ? '482915' : challenge?.otp_code;

  useEffect(() => { if (left <= 0) return; const t = setTimeout(() => setLeft((l) => l - 1), 1000); return () => clearTimeout(t); }, [left]);
  useEffect(() => {
    if (!challenge) return;
    const ms = new Date(challenge.expires_at).getTime() - Date.now();
    const t = setTimeout(() => setExpired(true), Math.max(ms, 0));
    return () => clearTimeout(t);
  }, [challenge]);
  useEffect(() => { if (expired) setMsg({ kind: 'expired', text: 'Ce code a expiré (validité 5 minutes). Demandez-en un nouveau.' }); }, [expired]);

  if (!challenge) return <Navigate to="/connexion" replace />;
  const locked = msg?.kind === 'locked';
  const resend = async () => {
    if (resending) return;
    setResending(true);
    try {
      setChallenge(await Api.resendLoginOtp(challenge.challenge_id)); setExpired(false); setMsg(null); setCode(''); setTries(0); setLeft(OTP_RESEND_COOLDOWN);
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) setLeft(OTP_RESEND_COOLDOWN);
      setMsg({ kind: 'error', text: e instanceof ApiError ? e.friendly : 'Envoi impossible.' });
    }
    finally { setResending(false); }
  };
  // Après une expiration, le bouton principal renvoie un nouveau challenge au lieu de vérifier l'ancien.
  const verify = async () => {
    if (expired) return resend();
    setBusy(true);
    try {
      const r = await Api.verifyLoginOtp({ challenge_id: challenge.challenge_id, otp_code: code });
      signIn(r.token, r.user); nav(homePath(r.user), { replace: true });
    } catch (e) {
      const n = tries + 1; setTries(n); setCode('');
      if (e instanceof ApiError && e.status === 429) setMsg({ kind: 'locked', text: 'Trop d’essais. Saisie bloquée temporairement.' });
      else if (n >= 3) setMsg({ kind: 'locked', text: 'Trop d’essais. Saisie bloquée temporairement.' });
      else if (e instanceof ApiError && e.status === 0) setMsg({ kind: 'error', text: e.message });
      else setMsg({ kind: 'bad', text: `Code incorrect. Il vous reste ${3 - n} essai${3 - n > 1 ? 's' : ''}. Saisissez-le de nouveau.` });
    } finally { setBusy(false); }
  };
  return (
    <Screen back="/connexion" bell={false} footer={
      <Button onClick={verify} loading={busy || (expired && resending)} disabled={resending || (!expired && (code.length < 6 || locked))} variant="primary">{expired ? 'Renvoyer le code' : 'Vérifier le code'}</Button>}>
      <h1 className="h1 px-1">{mode === 'inscription' ? 'Confirmez votre inscription' : 'Confirmez votre connexion'}</h1>
      <p className="mt-2 px-1 text-[16px] leading-snug text-muted">
        Saisissez le code à 6 chiffres.
        {demo && <><br />Démo : aucun SMS réel n’est envoyé.<br />Votre code : <strong className="font-bold tracking-wider text-navy">{demo}</strong></>}
      </p>
      <div className="mt-6"><OtpBoxes value={code} onChange={(v) => { setCode(v); if (msg?.kind === 'bad') setMsg(null); }} invalid={msg?.kind === 'bad' || locked} /></div>
      {msg && msg.kind !== 'error' ? (
        <div role="alert" className="mt-4 rounded-card bg-[#fff5f5] px-4 py-3 text-[15px] font-medium text-danger">{msg.text}
          <p className="mt-1 text-[13px] font-normal text-muted">{msg.kind === 'bad' ? 'Après 3 essais, la saisie est bloquée temporairement.' : msg.kind === 'expired' ? 'Un nouveau code annule le précédent.' : 'Réessayez dans quelques minutes.'}</p>
        </div>
      ) : <ErrorNote>{msg?.text}</ErrorNote>}
      {(!msg || msg.kind === 'error') && (
        <p className="note mt-4 text-center">{left > 0 ? `Rien reçu ? Renvoyer le code dans ${mmss(left)}` : <button className="font-semibold text-navy underline" disabled={resending} onClick={resend}>Renvoyer le code</button>}</p>
      )}
      {(msg?.kind === 'locked') && <FooterStack>{left > 0 ? <p className="note mt-4 text-center">Renvoyer le code dans {mmss(left)}</p> : <button className="btn-link mt-4" disabled={resending} onClick={resend}>Renvoyer le code</button>}</FooterStack>}
    </Screen>
  );
}
