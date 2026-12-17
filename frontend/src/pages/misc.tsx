import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertTriangle, Bell, Check, ChevronRight, Download, Lock, LockKeyhole, Phone, Shield, Star, UserRound } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { roleLabel } from '@/lib/format';
import { useOnline } from '@/lib/online';
import { Avatar, Button, Field, Screen, Tile } from '@/ui';

// Écrans transverses accessibles depuis les différents espaces utilisateur.
/* ---------- 29 · Profil ---------- */
const MENU = [
  { to: '/profil/informations', label: 'Mes informations', icon: UserRound, tone: 'navy' },
  { to: '/notifications', label: 'Notifications', icon: Bell, tone: 'brand' },
  { to: '/profil/securite', label: 'Sécurité', icon: LockKeyhole, tone: 'leaf' },
  { to: '/profil/donnees', label: 'Mes données et suppression', icon: LockKeyhole, tone: 'leaf' },
  { to: '/profil/aide', label: 'Aide et signalement', icon: Shield, tone: 'navy' },
] as const;
const INTERVENANT_REVIEWS = { to: '/i/avis', label: 'Mes avis', icon: Star, tone: 'brand' } as const;
export function ProfilePage() {
  const { user, signOut } = useAuth(); const nav = useNavigate();
  if (!user) return null;
  const menu = user.role === 'intervenant' ? [MENU[0], INTERVENANT_REVIEWS, ...MENU.slice(1)] : MENU;
  return (
    <Screen title="Profil" nav footer={<Button variant="secondary" onClick={async () => { await signOut(); nav('/connexion', { replace: true }); }}>Se déconnecter</Button>}>
      <div className="card flex items-center gap-3.5"><Avatar name={user.pseudonym} size={52} /><div><p className="text-[22px] font-bold text-navy">{user.pseudonym}</p><p className="text-[14px] text-muted">{roleLabel[user.role]} · vos coordonnées restent privées</p></div></div>
      <ul className="card mt-4 !p-0">{menu.map((m) => <li key={m.to} className="border-b border-line last:border-0"><Link to={m.to} className="focus-ring flex min-h-14 items-center justify-between gap-3 px-4 text-[17px] font-medium text-ink"><span className="flex min-w-0 flex-1 items-center gap-3"><Tile icon={m.icon} tone={m.tone} size={34} /><span>{m.label}</span></span><ChevronRight size={20} className="shrink-0 text-muted" aria-hidden /></Link></li>)}</ul>
    </Screen>
  );
}

function HelpPage() {
  const { user } = useAuth();
  const [notice, setNotice] = useState('');
  const faqs = [
    {
      question: 'Comment masquez-vous mes coordonnées ?',
      answer: 'Les numéros de téléphone, adresses e-mail et liens détectés dans les échanges sont masqués automatiquement. Gardez vos conversations dans la plateforme.',
    },
    {
      question: 'Que faire si la livraison est incomplète ?',
      answer: 'Ouvrez la mission et vérifiez les étapes et les preuves déposées. Si le problème persiste, signalez-le depuis la réception dans les 72 heures.',
    },
    {
      question: 'Comment demander un nouveau code de remise ?',
      answer: 'Ouvrez la mission concernée, puis choisissez « Code perdu ? Générer un nouveau code » sur l’écran du code de remise.',
    },
  ];

  return (
    <Screen title="Aide et signalement" bell={false} nav>
      <div className="flex flex-col gap-2.5">
        {faqs.map(({ question, answer }) => (
          <details key={question} className="card !p-0">
            <summary className="cursor-pointer px-4 py-4 text-[14px] font-bold text-navy">{question}</summary>
            <p className="border-t border-line px-4 py-3 text-[14px] leading-snug text-muted">{answer}</p>
          </details>
        ))}
      </div>
      <section className="card mt-4">
        <h2 className="text-[15px] font-bold text-navy">Signaler un contenu</h2>
        <p className="note mt-2.5">Un message suspect, une tentative de contact hors plateforme ou un comportement inapproprié ?</p>
        <Button type="button" variant="secondary" className="mt-2 !h-12 !border !border-line !bg-white !text-[16px] !font-semibold" onClick={() => setNotice("Le contact du support n’est pas encore disponible.")}>
          <AlertTriangle size={18} aria-hidden />Contacter le support
        </Button>
      </section>
      {notice && <p role="status" className="mt-3 rounded-field bg-sun-pale px-3.5 py-3 text-[14px] text-sun-ink">{notice}</p>}
      <p className="note mb-4 mt-4 text-center">Connecté en tant que {user?.pseudonym ?? '—'}</p>
    </Screen>
  );
}

function DataPage() {
  const [confirmed, setConfirmed] = useState(false);
  const [notice, setNotice] = useState('');

  return (
    <Screen title="Mes données" bell={false} nav>
      <section className="card">
        <h2 className="text-[15px] font-bold text-navy">Exporter mes données</h2>
        <p className="note mt-2.5">Recevez un fichier contenant votre profil, vos demandes, vos messages et vos paiements.</p>
        <Button type="button" variant="secondary" className="mt-2 !h-12 !border !border-line !bg-white !text-[16px] !font-semibold" onClick={() => setNotice("La demande d’export n’est pas encore disponible.")}>
          <Download size={18} aria-hidden />Demander l’export
        </Button>
      </section>

      <section className="card mt-4 border border-[#fed7d7]">
        <h2 className="text-[15px] font-bold text-danger">Supprimer mon compte</h2>
        <p className="note mt-2.5">Les missions en cours doivent être terminées. Les paiements et écritures comptables sont conservés selon la loi.</p>
        <label className="mt-3 flex items-start gap-2 text-[13px] leading-snug text-ink">
          <input type="checkbox" checked={confirmed} onChange={(event) => { setConfirmed(event.target.checked); setNotice(''); }} className="mt-0.5 size-[18px] shrink-0 accent-brand" />
          <span>Je comprends que cette action est définitive.</span>
        </label>
        <button type="button" disabled={!confirmed} onClick={() => setNotice("La suppression du compte n’est pas encore disponible.")} className="focus-ring mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-full border border-line bg-white px-4 text-[16px] font-semibold text-danger disabled:cursor-not-allowed disabled:text-danger/50">
          Supprimer définitivement
        </button>
      </section>
      {notice && <p role="status" className="mt-3 rounded-field bg-sun-pale px-3.5 py-3 text-[14px] text-sun-ink">{notice}</p>}
    </Screen>
  );
}

function SecurityPage() {
  const { signOut } = useAuth();
  const nav = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [notice, setNotice] = useState('');

  const updatePassword = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!currentPassword || !newPassword || !confirmation) {
      setNotice('Renseignez les trois champs du mot de passe.');
    } else if (newPassword.length < 8) {
      setNotice('Le nouveau mot de passe doit contenir au moins 8 caractères.');
    } else if (newPassword !== confirmation) {
      setNotice('Les mots de passe ne correspondent pas.');
    } else {
      setNotice("La modification du mot de passe n'est pas encore disponible.");
    }
  };

  return (
    <Screen title="Sécurité" bell={false} nav>
      <form onSubmit={updatePassword} className="flex flex-col gap-4">
        <h2 className="px-1 text-[12px] font-bold uppercase tracking-wide text-muted">Changer le mot de passe</h2>
        <Field label="Mot de passe actuel" type="password" autoComplete="current-password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} />
        <div>
          <Field label="Nouveau mot de passe" type="password" autoComplete="new-password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} />
          <p className="note mt-1.5 px-1">8 caractères minimum.</p>
        </div>
        <Field label="Confirmer le mot de passe" type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} />
        {notice && <p role="status" className="rounded-field bg-sun-pale px-3.5 py-3 text-[14px] text-sun-ink">{notice}</p>}
        <Button type="submit">Mettre à jour</Button>
      </form>

      <h2 className="mb-2 mt-5 px-1 text-[12px] font-bold uppercase tracking-wide text-muted">Connexion</h2>
      <div className="card flex items-center justify-between gap-3">
        <div>
          <p className="text-[15px] font-bold text-navy">Code de sécurité par SMS</p>
          <p className="text-[13px] text-muted">Demandé à chaque connexion</p>
        </div>
        <span aria-hidden className="relative h-8 w-14 shrink-0 rounded-full bg-leaf">
          <span className="absolute left-7 top-1 size-6 rounded-full bg-white shadow" />
        </span>
      </div>
      <div className="card mt-3 flex items-center gap-3">
        <Phone size={20} className="shrink-0 text-navy" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold text-ink">Appareil actuel</p>
          <p className="text-[13px] text-muted">Navigateur actuel · cet appareil</p>
        </div>
        <button type="button" className="focus-ring rounded px-1 py-2 text-[14px] font-semibold text-danger" onClick={async () => { await signOut(); nav('/connexion', { replace: true }); }}>
          Révoquer
        </button>
      </div>
    </Screen>
  );
}

function ProfileInfoPage() {
  const { user } = useAuth();
  const [pseudonym, setPseudonym] = useState(user?.pseudonym ?? '');
  const [notice, setNotice] = useState('');

  const save = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!pseudonym.trim()) {
      setNotice('Le pseudonyme est obligatoire.');
      return;
    }
    setNotice("La modification de vos informations n'est pas encore disponible.");
  };

  if (!user) return null;
  return (
    <Screen title="Mes informations" bell={false} nav>
      <form onSubmit={save} className="flex flex-col gap-4">
        <Field label="Pseudonyme" value={pseudonym} onChange={(event) => setPseudonym(event.target.value)} hint="Nom affiché aux autres utilisateurs." />
        <Field label="E-mail" value="Indisponible" readOnly hint="Jamais affiché aux autres utilisateurs." />
        <Field label="Téléphone" value="Indisponible" readOnly hint="Utilisé uniquement pour la connexion et les codes de sécurité." />
        <p className="flex items-start gap-2 rounded-field bg-panel px-3.5 py-3 text-[13px] leading-snug text-muted">
          <Lock size={14} className="mt-0.5 shrink-0 text-navy" aria-hidden />
          <span>Votre numéro et votre e-mail ne sont jamais communiqués aux intervenants ou aux clients.</span>
        </p>
        {notice && <p role="status" className="rounded-field bg-sun-pale px-3.5 py-3 text-[14px] text-sun-ink">{notice}</p>}
        <Button type="submit">Enregistrer</Button>
      </form>
    </Screen>
  );
}

export function InfoPage() {
  const { section = '' } = useParams();
  if (section === 'informations') return <ProfileInfoPage />;
  if (section === 'donnees') return <DataPage />;
  if (section === 'securite') return <SecurityPage />;
  if (section === 'aide') return <HelpPage />;
  return <HelpPage />;
}

/* ---------- 58 · Notifications ---------- */
const PREFS = [['offre', 'Nouvelle offre reçue'], ['etape', 'Étape de mission déclarée'], ['message', 'Nouveau message'], ['paiement', 'Paiement et litige']] as const;
function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`focus-ring relative h-8 w-14 shrink-0 rounded-full transition ${on ? 'bg-leaf' : 'bg-line'}`}><span className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all ${on ? 'left-7' : 'left-1'}`} /></button>;
}
export function NotificationsPage() {
  const [prefs, setPrefs] = useState<Record<string, boolean>>(() => { try { return JSON.parse(localStorage.getItem('rd_prefs') ?? '{"offre":true,"etape":true,"message":true,"paiement":true,"push":false}'); } catch { return { push: false }; } });
  const [note, setNote] = useState('');
  useEffect(() => { try { localStorage.setItem('rd_prefs', JSON.stringify(prefs)); } catch { /* ignoré */ } }, [prefs]);
  const setPush = async (on: boolean) => {
    if (on && 'Notification' in window) {
      const p = await Notification.requestPermission();
      if (p !== 'granted') return setNote('Notifications bloquées dans le navigateur. Autorisez-les dans les réglages du site.');
    }
    setNote(''); setPrefs({ ...prefs, push: on });
  };
  return (
    <Screen title="Notifications" bell={false}>
      <div className="card flex items-center justify-between"><div><p className="text-[17px] font-bold text-navy">Notifications push</p><p className="text-[13px] text-muted">Sur cet appareil</p></div><Toggle on={!!prefs.push} onChange={setPush} label="Notifications push sur cet appareil" /></div>
      <h2 className="mb-2 mt-5 px-2 text-[15px] font-bold text-navy">M’avertir pour</h2>
      <ul className="card !p-0">{PREFS.map(([k, l]) => <li key={k} className="flex min-h-14 items-center justify-between border-b border-line px-4 last:border-0"><span className="text-[16px]">{l}</span><Toggle on={!!prefs[k]} onChange={(v) => setPrefs({ ...prefs, [k]: v })} label={l} /></li>)}</ul>
      {note && <p role="alert" className="mt-3 rounded-field bg-sun-pale px-3.5 py-3 text-[14px] text-sun-ink">{note}</p>}
      <p className="note mt-4 px-1">Aucune notification ne contient de numéro ni d’e-mail. Vous pouvez les désactiver à tout moment.</p>
    </Screen>
  );
}

/* ---------- 56 · Hors connexion ---------- */
export function OfflinePage() {
  const on = useOnline(); const nav = useNavigate();
  const last = (() => { try { const t = localStorage.getItem('rd_last_sync'); return t ? new Date(t) : null; } catch { return null; } })();
  const when = last ? `${last.toDateString() === new Date().toDateString() ? 'aujourd’hui' : last.toLocaleDateString('fr-FR')}, ${last.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}` : '—';
  return (
    <Screen back={false} bell={false}>
      <h1 className="h1 mt-8 px-1 !text-[28px]">{on ? 'Connexion rétablie' : 'Vous êtes hors connexion'}</h1>
      <p className="mt-3 px-1 text-[16px] leading-snug text-muted">Vos missions déjà consultées restent disponibles. Le reste reprendra dès le retour du réseau.</p>
      <div className="card mt-6"><p className="mb-2 text-[16px] font-bold text-navy">Disponible sans réseau</p>{['Missions consultées récemment', 'Étapes, preuves et reçus déjà chargés'].map((t) => <p key={t} className="flex items-center gap-2.5 py-1.5 text-[15px]"><Check size={18} className="text-leaf" aria-hidden />{t}</p>)}</div>
      <div className="card mt-3"><p className="mb-2 text-[16px] font-bold text-navy">Nécessite le réseau</p>{['Chat et appel audio', 'Paiement et confirmation', 'Publier une demande'].map((t) => <p key={t} className="flex items-center gap-2.5 py-1.5 text-[15px] text-muted"><Lock size={16} aria-hidden />{t}</p>)}</div>
      <p className="note mt-6 px-1">Dernière mise à jour : {when}</p>
      <Button className="mt-4" onClick={() => (navigator.onLine ? nav(-1) : window.location.reload())}>Réessayer la connexion</Button>
    </Screen>
  );
}
