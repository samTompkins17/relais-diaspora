import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronRight, Lock } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { roleLabel } from '@/lib/format';
import { useOnline } from '@/lib/online';
import { Avatar, Button, Screen } from '@/ui';

/* ---------- 29 · Profil ---------- */
const MENU = [
  { to: '/profil/informations', label: 'Mes informations' }, { to: '/notifications', label: 'Notifications' }, { to: '/profil/securite', label: 'Sécurité' },
  { to: '/profil/donnees', label: 'Mes données et suppression' }, { to: '/profil/aide', label: 'Aide et signalement' },
];
export function ProfilePage() {
  const { user, signOut } = useAuth(); const nav = useNavigate();
  if (!user) return null;
  return (
    <Screen title="Profil" nav footer={<Button variant="secondary" onClick={async () => { await signOut(); nav('/connexion', { replace: true }); }}>Se déconnecter</Button>}>
      <div className="card flex items-center gap-3.5"><Avatar name={user.pseudonym} size={52} /><div><p className="text-[22px] font-bold text-navy">{user.pseudonym}</p><p className="text-[14px] text-muted">{roleLabel[user.role]} · vos coordonnées restent privées</p></div></div>
      <ul className="card mt-4 !p-0">{MENU.map((m) => <li key={m.to} className="border-b border-line last:border-0"><Link to={m.to} className="focus-ring flex min-h-14 items-center justify-between px-4 text-[17px] font-medium text-ink">{m.label}<ChevronRight size={20} className="text-muted" aria-hidden /></Link></li>)}</ul>
    </Screen>
  );
}

const INFO: Record<string, { title: string; body: string[] }> = {
  securite: { title: 'Sécurité', body: ['Votre mot de passe est stocké haché. Chaque connexion demande un code à 6 chiffres.', 'Votre session peut être révoquée : « Se déconnecter » ferme le jeton sur le serveur.', 'Personne ne voit votre téléphone ni votre e-mail. Les appels passent par l’application, sans enregistrement.'] },
  donnees: { title: 'Mes données et suppression', body: ['Finalité : mettre en relation clients et intervenants et sécuriser les paiements simulés de la plateforme.', 'Consentement : donné à l’inscription, retirable à tout moment.', 'Durée de conservation et suppression : contactez le responsable via « Aide et signalement » pour demander l’effacement de vos données (loi togolaise n° 2019-014).'] },
  aide: { title: 'Aide et signalement', body: ['Un message ou un comportement vous semble abusif ? Ouvrez le chat de la mission : tout échange de contact est détecté et signalé à un responsable.', 'En cas de litige sur un paiement, ouvrez-le depuis l’écran « Réception » dans les 72 h.'] },
};
export function InfoPage() {
  const { section = '' } = useParams(); const { user } = useAuth();
  if (section === 'informations') {
    return <Screen title="Mes informations"><div className="card">{[['Pseudonyme', user?.pseudonym], ['Rôle', user && roleLabel[user.role]], ['Statut', user?.status]].map(([k, v]) => <div key={k} className="row"><span className="text-muted">{k}</span><span className="font-bold text-navy">{v}</span></div>)}</div><p className="note mt-3 px-1"><Lock size={12} className="mr-1 inline" aria-hidden />E-mail et téléphone ne sont jamais affichés aux autres utilisateurs.</p></Screen>;
  }
  const i = INFO[section] ?? INFO.aide;
  return <Screen title={i.title}><div className="card flex flex-col gap-3 text-[15px] leading-snug text-ink">{i.body.map((b) => <p key={b}>{b}</p>)}</div></Screen>;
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
