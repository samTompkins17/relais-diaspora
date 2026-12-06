import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";
import type { AppScreen, Navigate, Role } from "../app-model";

export type IconName =
  | "back" | "home" | "offers" | "chat" | "receipt" | "plus" | "pin"
  | "clock" | "check" | "shield" | "image" | "send" | "phone" | "mic"
  | "close" | "search" | "users" | "role" | "settings" | "database"
  | "alert" | "calendar" | "camera" | "upload" | "chevron" | "bell"
  | "person" | "volume" | "wifi";

const iconPaths: Record<IconName, ReactNode> = {
  back: <path d="m15 18-6-6 6-6" />,
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
  offers: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18M7 14h4M7 17h8" /></>,
  chat: <><path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z" /></>,
  receipt: <><path d="M4 3h16v18l-3-2-3 2-3-2-3 2-4-2V3Z" /><path d="M8 8h8M8 12h8M8 16h4" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  pin: <><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
  image: <><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></>,
  send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
  phone: <><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.4 19.4 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.5 2.7a2 2 0 0 1-.6 1.9L7.7 9.6a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 1.9-.6l2.7.5a2 2 0 0 1 1.7 2Z" /></>,
  mic: <><rect x="9" y="2" width="6" height="12" rx="3" /><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8" /></>,
  close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
  users: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM20 8v6M23 11h-6" /></>,
  role: <><circle cx="12" cy="8" r="3" /><path d="M5 20a7 7 0 0 1 14 0M19 4l2 2-2 2" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4L7.3 15a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" /></>,
  database: <><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3" /></>,
  alert: <><path d="m10.3 3.9-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.7-3.1l-8-14a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4M12 17h.01" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 11h18" /></>,
  camera: <><path d="M14 4h-4L8 7H4v13h16V7h-4l-2-3Z" /><circle cx="12" cy="13" r="3" /></>,
  upload: <><path d="M12 16V4M7 9l5-5 5 5M4 20h16" /></>,
  chevron: <path d="m9 18 6-6-6-6" />,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  person: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  volume: <><path d="M11 5 6 9H3v6h3l5 4V5Z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></>,
  wifi: <><path d="M5 12.55a11 11 0 0 1 14.08 0M1.42 9a16 16 0 0 1 21.16 0M8.53 16.11a6 6 0 0 1 6.95 0M12 20h.01" /></>,
};

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{iconPaths[name]}</svg>;
}

export function Button({
  children,
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "accent" | "outline" | "danger" | "plain";
}) {
  return <button className={`button button-${variant} ${className}`.trim()} {...props}>{children}</button>;
}

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`card ${className}`.trim()}>{children}</section>;
}

export function PageHeading({
  title,
  onBack,
  aside,
}: {
  title: string;
  onBack?: () => void;
  aside?: ReactNode;
}) {
  return <header className="page-heading">
    {onBack && <button className="back-button" type="button" onClick={onBack}><Icon name="back" size={18} /><span>Retour</span></button>}
    <h1>{title}</h1>
    {aside && <div className="heading-aside">{aside}</div>}
    <span className="heading-notification" role="img" aria-label="Notifications"><Icon name="bell" size={19} /></span>
  </header>;
}

export function StatusPill({ children, tone = "green" }: { children: ReactNode; tone?: "green" | "amber" | "red" | "muted" }) {
  return <span className={`status-pill status-${tone}`}>{children}</span>;
}

export function ImagePlaceholder({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`image-placeholder ${className}`.trim()}><Icon name="image" size={16} /><span>{children}</span></div>;
}

const navItems: Record<Role, Array<{ label: string; icon: IconName; screen: AppScreen }>> = {
  client: [
    { label: "Accueil", icon: "home", screen: "clientHome" },
    { label: "Demandes", icon: "offers", screen: "clientRequests" },
    { label: "Messages", icon: "chat", screen: "clientMessages" },
    { label: "Profil", icon: "person", screen: "clientProfile" },
  ],
  provider: [
    { label: "Accueil", icon: "home", screen: "providerHome" },
    { label: "Demandes", icon: "offers", screen: "availableRequests" },
    { label: "Messages", icon: "chat", screen: "providerMessages" },
    { label: "Profil", icon: "person", screen: "providerProfile" },
  ],
  moderator: [
    { label: "Accueil", icon: "home", screen: "moderatorHome" },
    { label: "Intervenants", icon: "users", screen: "providers" },
    { label: "Alertes", icon: "alert", screen: "alerts" },
    { label: "Litiges", icon: "receipt", screen: "disputes" },
  ],
  admin: [
    { label: "Accueil", icon: "home", screen: "adminHome" },
    { label: "Utilisateurs", icon: "users", screen: "adminUsers" },
    { label: "Rôles", icon: "role", screen: "adminRoles" },
    { label: "Paramètres", icon: "settings", screen: "adminSettings" },
  ],
};

export function BottomNavigation({
  role,
  screen,
  navigate,
}: {
  role: Role;
  screen: AppScreen;
  navigate: Navigate;
}) {
  return <nav className="bottom-navigation" aria-label="Navigation principale">
    {navItems[role].map((item) => <button
      type="button"
      key={item.label}
      className={`nav-link${screen === item.screen ? " is-active" : ""}`}
      aria-current={screen === item.screen ? "page" : undefined}
      onClick={() => navigate(item.screen)}
    ><Icon name={item.icon} size={19} /><span>{item.label}</span></button>)}
  </nav>;
}

export function AppFrame({
  role,
  screen,
  navigate,
  showNavigation,
  children,
}: {
  role: Role;
  screen: AppScreen;
  navigate: Navigate;
  showNavigation: boolean;
  children: ReactNode;
}) {
  return <div className="app-frame">
    <main className="screen-content">{children}</main>
    {showNavigation && <BottomNavigation role={role} screen={screen} navigate={navigate} />}
  </div>;
}

export function Field({
  label,
  id,
  className = "",
  hint,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  id: string;
  className?: string;
  hint?: string;
}) {
  return <div className={`field ${className}`.trim()}>
    <label htmlFor={id}>{label}</label>
    <input id={id} {...props} />
    {hint && <small className="field-hint">{hint}</small>}
  </div>;
}
