import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent } from "react";
import type { Role } from "../app-model";
import { Icon } from "../components/ui";

type AuthView = "login" | "register" | "otp";
type OtpPurpose = "connection" | "account";
type OtpFeedback = "none" | "incorrect" | "expired" | "locked";

const demoRoles: Array<{ value: Role; label: string }> = [
  { value: "client", label: "Client" },
  { value: "provider", label: "Intervenant" },
  { value: "moderator", label: "Responsable" },
  { value: "admin", label: "Administrateur" },
];

function NotificationBell() {
  return <svg aria-hidden="true" className="auth-notification" viewBox="0 0 24 24" fill="none">
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" />
  </svg>;
}

export function AuthScreen({
  role,
  onRoleChange,
  onLogin,
}: {
  role: Role;
  onRoleChange: (role: Role) => void;
  onLogin: () => void;
}) {
  const [view, setView] = useState<AuthView>("login");
  const [otpPurpose, setOtpPurpose] = useState<OtpPurpose>("connection");
  const [otpDigits, setOtpDigits] = useState<string[]>(() => Array(6).fill(""));
  const [otpFeedback, setOtpFeedback] = useState<OtpFeedback>("none");
  const [attemptsRemaining, setAttemptsRemaining] = useState(3);
  const [resendSeconds, setResendSeconds] = useState(45);
  const [expirationVersion, setExpirationVersion] = useState(0);
  const otpRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (view !== "otp" || resendSeconds === 0 || otpFeedback === "locked") return;
    const timer = window.setTimeout(() => setResendSeconds((seconds) => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [otpFeedback, resendSeconds, view]);

  useEffect(() => {
    if (view !== "otp") return;
    const timer = window.setTimeout(() => {
      setOtpFeedback((feedback) => feedback === "locked" ? feedback : "expired");
      setResendSeconds(0);
    }, 5 * 60 * 1000);
    return () => window.clearTimeout(timer);
  }, [expirationVersion, view]);

  function startOtp(purpose: OtpPurpose) {
    setOtpPurpose(purpose);
    setOtpDigits(Array(6).fill(""));
    setOtpFeedback("none");
    setAttemptsRemaining(3);
    setResendSeconds(45);
    setExpirationVersion((version) => version + 1);
    setView("otp");
  }

  function resendOtp() {
    setOtpDigits(Array(6).fill(""));
    setOtpFeedback("none");
    setAttemptsRemaining(3);
    setResendSeconds(45);
    setExpirationVersion((version) => version + 1);
  }

  function changeOtpDigit(index: number, value: string) {
    const digits = value.replace(/\D/g, "");
    if (!digits) {
      const next = [...otpDigits];
      next[index] = "";
      setOtpDigits(next);
      setOtpFeedback("none");
      return;
    }

    const next = [...otpDigits];
    digits.slice(0, 6 - index).split("").forEach((digit, offset) => {
      next[index + offset] = digit;
    });
    setOtpDigits(next);
    setOtpFeedback("none");
    otpRefs.current[Math.min(index + digits.length, 5)]?.focus();
  }

  function pasteOtp(event: ClipboardEvent<HTMLInputElement>, index: number) {
    const digits = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6 - index);
    if (!digits) return;
    event.preventDefault();
    const next = [...otpDigits];
    digits.split("").forEach((digit, offset) => {
      next[index + offset] = digit;
    });
    setOtpDigits(next);
    setOtpFeedback("none");
    otpRefs.current[Math.min(index + digits.length, 5)]?.focus();
  }

  function verifyOtp(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (otpFeedback === "expired") {
      resendOtp();
      return;
    }
    if (otpFeedback === "locked") return;

    if (otpDigits.join("") === "123456") {
      onLogin();
      return;
    }

    const remaining = attemptsRemaining - 1;
    setAttemptsRemaining(remaining);
    setOtpFeedback(remaining === 0 ? "locked" : "incorrect");
  }

  const isLocked = otpFeedback === "locked";
  const isExpired = otpFeedback === "expired";
  const canResend = resendSeconds === 0 && !isLocked;

  if (view === "otp") {
    const title = otpPurpose === "account" ? "Confirmez votre compte" : "Confirmez votre connexion";

    return <main className="auth-otp-page">
      <header className="auth-topbar">
        <button className="auth-back" type="button" onClick={() => setView(otpPurpose === "account" ? "register" : "login")}>
          <Icon name="back" size={15} />
          <span>Retour</span>
        </button>
      </header>

      <h1 className="auth-page-title">{title}</h1>
      <p className="auth-otp-description">
        Saisissez le code à 6 chiffres.
        <span>Ce code expire au bout de 5 minutes.</span>
      </p>

      <form className="auth-otp-form" onSubmit={verifyOtp}>
        <div className={`auth-otp-inputs${otpFeedback === "incorrect" || isLocked ? " has-error" : ""}`} role="group" aria-label="Code de vérification à 6 chiffres">
          {otpDigits.map((digit, index) => (
            <input
              key={index}
              ref={(input) => { otpRefs.current[index] = input; }}
              aria-label={`Chiffre ${index + 1} sur 6`}
              autoComplete={index === 0 ? "one-time-code" : "off"}
              autoFocus={index === 0}
              className="auth-otp-digit"
              disabled={isLocked || isExpired}
              inputMode="numeric"
              maxLength={1}
              pattern="[0-9]"
              required
              type="text"
              value={digit}
              onChange={(event) => changeOtpDigit(index, event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Backspace" && !digit && index > 0) {
                  otpRefs.current[index - 1]?.focus();
                }
              }}
              onPaste={(event) => pasteOtp(event, index)}
            />
          ))}
        </div>

        <button
          className="auth-resend"
          disabled={!canResend}
          type="button"
          onClick={resendOtp}
        >
          {canResend ? "Renvoyer le code" : `Renvoyer le code dans 00:${String(resendSeconds).padStart(2, "0")}`}
        </button>

        {otpFeedback === "incorrect" && <p className="auth-code-alert auth-code-alert-warning" role="alert">
          <Icon name="alert" size={17} />
          <span>Code incorrect. Il vous reste {attemptsRemaining} essais. Saisissez-le de nouveau.</span>
        </p>}
        {isExpired && <p className="auth-code-alert auth-code-alert-warning" role="alert">
          <Icon name="alert" size={17} />
          <span>Ce code a expiré. Demandez-en un nouveau pour continuer.</span>
        </p>}
        {isLocked && <>
          <p className="auth-code-alert auth-code-alert-danger" role="alert">
            <Icon name="alert" size={17} />
            <span>Trop d’essais. La saisie est bloquée temporairement.</span>
          </p>
          <p className="auth-lock-hint">Réessayez après quelques minutes.</p>
        </>}

        <div className="auth-action-bar">
          <button
            className="auth-submit"
            disabled={!isExpired && (isLocked || otpDigits.some((digit) => !digit))}
            type="submit"
          >
            {isExpired || isLocked ? "Renvoyer le code" : "Vérifier le code"}
          </button>
          <button className="auth-demo-bypass" type="button" onClick={onLogin}>
            Continuer sans code (démo)
          </button>
        </div>
      </form>
    </main>;
  }

  if (view === "register") {
    return <main className="auth-register-page">
      <header className="auth-topbar">
        <button className="auth-back" type="button" onClick={() => setView("login")}>
          <Icon name="back" size={15} />
          <span>Retour</span>
        </button>
        <NotificationBell />
      </header>

      <h1 className="auth-page-title">Créer un compte</h1>
      <p className="auth-role-label">JE SUIS</p>
      <div className="auth-account-roles" role="group" aria-label="Type de compte">
        <button
          aria-pressed={role === "client"}
          className={role === "client" ? "is-selected" : ""}
          type="button"
          onClick={() => onRoleChange("client")}
        >Client</button>
        <button
          aria-pressed={role === "provider"}
          className={role === "provider" ? "is-selected" : ""}
          type="button"
          onClick={() => onRoleChange("provider")}
        >Intervenant</button>
      </div>

      <form className="auth-register-form" onSubmit={(event) => {
        event.preventDefault();
        startOtp("account");
      }}>
        <label className="auth-field">
          <span>PSEUDONYME</span>
          <input autoComplete="nickname" name="nickname" placeholder="Ex. Awa" required />
          <small>Affiché sur votre profil à la place de votre nom légal.</small>
        </label>
        <label className="auth-field">
          <span>E-MAIL</span>
          <input autoComplete="email" name="email" placeholder="vous@exemple.com" required type="email" />
        </label>
        <label className="auth-field">
          <span>TÉLÉPHONE</span>
          <input autoComplete="tel" inputMode="tel" name="phone" placeholder="+228 90 00 00 00" required type="tel" />
          <small>Jamais partagé sans votre autorisation.</small>
        </label>
        <label className="auth-field">
          <span>MOT DE PASSE</span>
          <input autoComplete="new-password" minLength={8} name="password" placeholder="Choisissez un mot de passe" required type="password" />
        </label>

        <label className="auth-consent">
          <input defaultChecked required type="checkbox" />
          <span>J’accepte les conditions d’utilisation et la politique de confidentialité.</span>
        </label>

        <div className="auth-action-bar">
          <button className="auth-submit" type="submit">Créer mon compte</button>
          <p className="auth-bottom-note">
            Déjà membre ? <button type="button" onClick={() => setView("login")}>Se connecter</button>
          </p>
        </div>
      </form>
    </main>;
  }

  return <main className="auth-login-page">
    <section className="auth-hero" aria-label="Relais Diaspora">
      <h1 className="sr-only">Relais Diaspora</h1>
      <p className="sr-only">Confiez vos courses et démarches au pays à un intervenant de confiance.</p>
      <div className="auth-hero-badges">
        <span><Icon name="shield" size={13} /> Paiement sécurisé</span>
        <span><Icon name="check" size={13} /> Profil vérifié</span>
      </div>
    </section>

    <section className="auth-login-card">
      <div className="auth-tabs" role="group" aria-label="Accès au compte">
        <button aria-pressed="true" className="is-selected" type="button">Connexion</button>
        <button aria-pressed="false" type="button" onClick={() => setView("register")}>Créer un compte</button>
      </div>

      <form className="auth-login-form" onSubmit={(event) => {
        event.preventDefault();
        startOtp("connection");
      }}>
        <label className="auth-field">
          <span>E-MAIL</span>
          <input autoComplete="username" name="email" placeholder="vous@exemple.com" required type="email" />
        </label>
        <label className="auth-field">
          <span>MOT DE PASSE</span>
          <input autoComplete="current-password" name="password" placeholder="Votre mot de passe" required type="password" />
        </label>
        <button className="auth-submit" type="submit">Se connecter</button>
      </form>

      <p className="auth-bottom-note">
        Pas de compte ? <button type="button" onClick={() => setView("register")}>Créer un compte</button>
      </p>
      <details className="auth-demo-tools">
        <summary>Accéder aux espaces de démonstration</summary>
        <label htmlFor="demo-role">Choisir un espace</label>
        <select
          id="demo-role"
          value={role}
          onChange={(event) => {
            const selectedRole = demoRoles.find(({ value }) => value === event.currentTarget.value);
            if (selectedRole) onRoleChange(selectedRole.value);
          }}
        >
          {demoRoles.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
        </select>
      </details>
    </section>
  </main>;
}
