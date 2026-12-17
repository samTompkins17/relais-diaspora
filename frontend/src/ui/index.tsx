import { useEffect, useRef, type ComponentType, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AlertTriangle, Bell, Building2, ChevronLeft, ClipboardList, Home, List, Loader2, MessageCircle, Settings, ShoppingCart, ShieldCheck, Tag, User, Users, WifiOff, Wrench, type LucideProps } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useOnline } from '@/lib/online';
import { pad6 } from '@/lib/format';
import type { UserRole } from '@/api/types';

export { ChevronLeft, Bell };

// Composants d'interface communs : garder ici les comportements et styles partagés entre les écrans.
/* ---------- Marque ---------- */
export function LogoMark({ className = 'size-24', fg = '#fff', accent = '#2f855a' }: { className?: string; fg?: string; accent?: string }) {
  return (
    <svg viewBox="0 0 104 104" className={className} role="img" aria-label="Relais Diaspora">
      <path d="M30 14h30a22 22 0 0 1 0 44H44v32H30z M44 28v16h14a8 8 0 0 0 0-16z" fill={fg} fillRule="evenodd" />
      <path d="M48 52c14-4 34 2 38 22l-10 3c-2-11-12-15-20-13z" fill={accent} />
      <path d="M52 58l30 34" stroke={accent} strokeWidth="11" strokeLinecap="round" />
    </svg>
  );
}
export function Wordmark() {
  return (
    <div className="flex items-center gap-2 text-[22px] font-extrabold text-navy">
      <span className="rounded-md bg-leaf px-2 py-0.5 text-white">Relais</span>Diaspora
    </div>
  );
}

// En-tête des écrans d'accueil : logo + nom + cloche, identique sur tous les espaces.
export function BrandHeader() {
  return (
    <div className="flex items-center justify-between px-1 pt-1">
      <div className="flex items-center gap-2">
        <LogoMark className="size-9 rounded-lg bg-navy p-1.5" />
        <span className="text-[18px] font-extrabold tracking-tight text-navy">Relais Diaspora</span>
      </div>
      <Link to="/notifications" aria-label="Notifications" className="focus-ring flex size-11 items-center justify-center rounded-full text-navy"><Bell size={26} strokeWidth={1.8} /></Link>
    </div>
  );
}

/* ---------- Mise en page ---------- */
const NAVS: Record<UserRole, { to: string; label: string; icon: ComponentType<LucideProps> }[]> = {
  client: [
    { to: '/accueil', label: 'Accueil', icon: Home }, { to: '/demandes', label: 'Demandes', icon: List },
    { to: '/messages', label: 'Messages', icon: MessageCircle }, { to: '/profil', label: 'Profil', icon: User },
  ],
  intervenant: [
    { to: '/i/demandes', label: 'Demandes', icon: List }, { to: '/i/offres', label: 'Mes offres', icon: Tag },
    { to: '/messages', label: 'Messages', icon: MessageCircle }, { to: '/profil', label: 'Profil', icon: User },
  ],
  responsable: [
    { to: '/r/accueil', label: 'Accueil', icon: Home }, { to: '/r/intervenants', label: 'Intervenants', icon: Users },
    { to: '/r/alertes', label: 'Alertes', icon: AlertTriangle }, { to: '/r/litiges', label: 'Litiges', icon: ClipboardList },
    { to: '/profil', label: 'Profil', icon: User },
  ],
  administrateur: [
    { to: '/a/accueil', label: 'Accueil', icon: Home }, { to: '/a/utilisateurs', label: 'Utilisateurs', icon: Users },
    { to: '/a/parametres', label: 'Paramètres', icon: Settings }, { to: '/profil', label: 'Profil', icon: User },
  ],
};
export function BottomNav() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <nav aria-label="Navigation principale" className="sticky bottom-0 z-20 flex border-t border-line bg-panel pb-[env(safe-area-inset-bottom)]">
      {NAVS[user.role].map(({ to, label, icon: I }) => (
        <NavLink key={to} to={to} className={({ isActive }) => `focus-ring relative flex flex-1 flex-col items-center gap-1 whitespace-nowrap pb-2 pt-2.5 text-[11px] ${isActive ? 'font-bold text-navy after:absolute after:bottom-0 after:h-1 after:w-28 after:rounded-t-full after:bg-navy' : 'text-muted'}`}>
          <I size={22} strokeWidth={1.8} aria-hidden />{label}
        </NavLink>
      ))}
    </nav>
  );
}

export function OfflineBanner() {
  const on = useOnline();
  if (on) return null;
  return (
    <Link to="/hors-connexion" className="flex items-center justify-center gap-2 bg-sun-pale px-4 py-2 text-[13px] font-semibold text-sun-ink">
      <WifiOff size={16} aria-hidden /> Hors connexion · missions consultées disponibles
    </Link>
  );
}

interface ScreenProps {
  title?: ReactNode; back?: boolean | string; bell?: boolean; headerAction?: ReactNode; nav?: boolean; footer?: ReactNode; children?: ReactNode; className?: string; center?: boolean;
}
export function Screen({ title, back = true, bell = true, headerAction, nav = false, footer, children, className = '', center }: ScreenProps) {
  const go = useNavigate();
  return (
    <div className="shell">
      <OfflineBanner />
      <header className="flex items-center justify-between px-6 pb-3 pt-[max(1.25rem,env(safe-area-inset-top))]">
        {back ? (
          <button onClick={() => (typeof back === 'string' ? go(back) : go(-1))} className="focus-ring -ml-1 flex min-h-11 items-center gap-1 rounded-lg pr-3 text-[17px] font-medium text-navy">
            <ChevronLeft size={24} aria-hidden /> Retour
          </button>
        ) : <span />}
        {headerAction ?? (bell && (
          <Link to="/notifications" aria-label="Notifications" className="focus-ring -mr-2 flex size-11 items-center justify-center rounded-full text-navy"><Bell size={24} strokeWidth={1.8} /></Link>
        ))}
      </header>
      <main className={`flex-1 px-5 ${center ? 'text-center' : ''} ${className}`}>
        {title && <h1 className="h1 mb-4 px-1">{title}</h1>}
        {children}
      </main>
      {footer && <div className="sticky bottom-0 z-10 border-t border-line bg-panel px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-4">{footer}</div>}
      {nav && <BottomNav />}
    </div>
  );
}
export const FooterStack = ({ children }: { children: ReactNode }) => <div className="flex flex-col gap-2.5">{children}</div>;

/* ---------- Éléments ---------- */
export function Button({ variant = 'primary', loading, children, ...p }: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'link' | 'danger' | 'success'; loading?: boolean }) {
  const cls = variant === 'primary' ? 'btn-primary' : variant === 'secondary' ? 'btn-secondary' : variant === 'success' ? 'flex h-[50px] w-full items-center justify-center gap-2 rounded-full bg-leaf text-[17px] font-semibold text-white transition active:scale-[.99] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-leaf focus-visible:ring-offset-2' : variant === 'danger' ? 'btn-link !text-danger' : 'btn-link';
  return <button {...p} disabled={p.disabled || loading} className={`${cls} ${p.className ?? ''}`}>{loading && <Loader2 className="animate-spin" size={20} aria-hidden />}{children}</button>;
}
export function Field({ label, hint, icon, ...p }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: ReactNode; icon?: ReactNode }) {
  const id = p.id ?? `f-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input id={id} {...p} className={`input ${p.className ?? ''}`} />
      {hint && <p className="note mt-1.5 flex items-center gap-1.5 px-1">{icon}{hint}</p>}
    </div>
  );
}
export function Area({ label, ...p }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  const id = `a-${label.replace(/\W+/g, '-').toLowerCase()}`;
  return <div><label htmlFor={id} className="label">{label}</label><textarea id={id} {...p} className="input" /></div>;
}
export const Badge = ({ children, tone = 'default' }: { children: ReactNode; tone?: 'default' | 'sun' | 'leaf' | 'danger' }) => (
  <span className={`badge ${tone === 'sun' ? 'badge-sun' : tone === 'leaf' ? 'badge-leaf' : tone === 'danger' ? 'badge-danger' : ''}`}>{children}</span>
);
export const Avatar = ({ name, size = 40 }: { name?: string; size?: number }) => (
  <span aria-hidden style={{ width: size, height: size, fontSize: size * 0.42 }} className="flex shrink-0 items-center justify-center rounded-full bg-navy font-bold text-white">{(name?.trim()[0] ?? '?').toUpperCase()}</span>
);
export function Tile({ icon: I, tone = 'navy', size = 40 }: { icon: ComponentType<LucideProps>; tone?: 'navy' | 'leaf' | 'brand'; size?: number }) {
  const bg = tone === 'navy' ? 'bg-navy' : tone === 'leaf' ? 'bg-leaf' : 'bg-brand';
  return <span style={{ width: size, height: size }} className={`flex shrink-0 items-center justify-center rounded-[10px] text-white ${bg}`}><I size={size * 0.5} strokeWidth={1.8} aria-hidden /></span>;
}
export const typeIcon = { course: ShoppingCart, service: Wrench, maison: Home, construction: Building2 } as const;
export const typeTone = { course: 'navy', service: 'leaf', maison: 'brand', construction: 'navy' } as const;
export const ShieldIcon = ShieldCheck;

export function Segmented({ options, value, onChange, pill = false }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void; pill?: boolean }) {
  if (pill) {
    return (
      <div role="tablist" className="flex gap-2.5">
        {options.map((o) => (
          <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
            className={`focus-ring h-11 rounded-full px-5 text-[15px] font-semibold ${value === o.value ? 'bg-navy text-white' : 'bg-pill text-navy'}`}>{o.label}</button>
        ))}
      </div>
    );
  }
  return (
    <div role="tablist" className="flex rounded-full bg-navy/10 p-[3px]">
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} onClick={() => onChange(o.value)}
          className={`focus-ring h-10 flex-1 rounded-full text-[15px] font-semibold text-navy ${value === o.value ? 'bg-white shadow-[0_1px_1.5px_rgba(0,0,0,.15)]' : ''}`}>{o.label}</button>
      ))}
    </div>
  );
}
export function Stepper({ step, total = 3, label }: { step: number; total?: number; label: string }) {
  return (
    <div className="px-1" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-label={`Étape ${step} sur ${total}`}>
      <div className="flex gap-1.5">{Array.from({ length: total }, (_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < step ? 'bg-navy' : 'bg-line'}`} />)}</div>
      <p className="note mt-1.5">Étape {step} sur {total} · {label}</p>
    </div>
  );
}
export const ErrorNote = ({ children }: { children?: ReactNode }) => (children ? <p role="alert" className="mt-3 rounded-field bg-[#fff5f5] px-3.5 py-3 text-[14px] font-medium text-danger">{children}</p> : null);
export const Loading = () => <div className="flex justify-center py-16 text-navy" role="status" aria-label="Chargement"><Loader2 className="animate-spin" size={28} /></div>;
export const Empty = ({ children }: { children: ReactNode }) => <p className="py-12 text-center text-[15px] text-muted">{children}</p>;
export function Warn({ children, tone = 'sun' }: { children: ReactNode; tone?: 'sun' | 'danger' | 'leaf' }) {
  const c = tone === 'sun' ? 'bg-sun-pale text-sun-ink' : tone === 'leaf' ? 'bg-leaf-pale text-leaf' : 'bg-[#fff5f5] text-danger';
  return <div role="note" className={`flex items-start gap-3 rounded-card px-4 py-3.5 text-[15px] leading-snug ${c}`}><AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden />{children}</div>;
}
export function Stat({ k, v, tone }: { k: string; v: ReactNode; tone?: 'brand' }) {
  return <div className="row"><span className="text-[15px] text-muted">{k}</span><span className={`text-[15px] font-bold ${tone === 'brand' ? 'text-brand' : 'text-navy'}`}>{v}</span></div>;
}
export function Pills({ options, value, onChange }: { options: { value: string; label: string }[]; value: string; onChange: (v: string) => void }) {
  return <Segmented pill options={options} value={value} onChange={onChange} />;
}

/* ---------- Code à 6 chiffres ---------- */
export function OtpBoxes({ value, onChange, invalid, autoFocus = true }: { value: string; onChange: (v: string) => void; invalid?: boolean; autoFocus?: boolean }) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = pad6(value.split(''));
  useEffect(() => { if (autoFocus) refs.current[Math.min(value.length, 5)]?.focus(); }, [autoFocus, value.length]);
  const set = (i: number, d: string) => { const a = [...digits]; a[i] = d; onChange(a.join('').slice(0, 6)); };
  return (
    <div className="flex justify-between gap-2" role="group" aria-label="Code à 6 chiffres">
      {digits.map((d, i) => (
        <input key={i} ref={(el) => { refs.current[i] = el; }} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={1} value={d} aria-label={`Chiffre ${i + 1}`}
          onChange={(e) => { const v = e.target.value.replace(/\D/g, ''); if (v) { set(i, v.slice(-1)); refs.current[i + 1]?.focus(); } else set(i, ''); }}
          onKeyDown={(e) => { if (e.key === 'Backspace' && !d && i > 0) { refs.current[i - 1]?.focus(); } }}
          onPaste={(e) => { const t = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6); if (t) { e.preventDefault(); onChange(t); } }}
          className={`h-14 w-full min-w-0 rounded-field border bg-white text-center text-[24px] font-bold text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-navy ${invalid ? 'border-danger' : i === value.length ? 'border-navy border-2' : 'border-line'}`} />
      ))}
    </div>
  );
}
