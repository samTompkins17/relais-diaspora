import { useState } from "react";
import type { AppScreen, Navigate, Notify, Role } from "../app-model";
import { Button, Card, Icon, PageHeading, StatusPill } from "../components/ui";

interface CommonScreensProps {
  screen: AppScreen;
  role: Role;
  navigate: Navigate;
  notify: Notify;
}

const conversations = [
  { name: "Koffi A.", detail: "Je suis en route vers le marché.", time: "14:32", unread: true, initial: "K" },
  { name: "Akouvi M.", detail: "Merci pour votre proposition.", time: "Hier", unread: false, initial: "A" },
  { name: "Yao M.", detail: "Le reçu est ajouté aux preuves.", time: "Lun.", unread: false, initial: "Y" },
];

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return <div className="settings-toggle-row">
    <span>{label}</span>
    <button className={`switch${checked ? " is-on" : ""}`} type="button" role="switch" aria-checked={checked} aria-label={label} onClick={onChange}><span /></button>
  </div>;
}

export function CommonScreens({ screen, role, navigate, notify }: CommonScreensProps) {
  const [notifications, setNotifications] = useState({
    push: true,
    offers: true,
    stages: true,
    messages: true,
    payments: true,
  });
  const isClient = role === "client";
  const profileScreen = isClient ? "clientProfile" : "providerProfile";
  const home = isClient ? "clientHome" : "providerHome";
  const chat = isClient ? "clientChat" : "providerChat";

  if (screen === "clientRequests") {
    return <>
      <PageHeading title="Mes demandes" onBack={() => navigate("clientHome")} />
      <div className="request-cards">
        <button className="request-list-card" type="button" onClick={() => navigate("offersList")}>
          <div className="card-title-row"><strong>Courses de décembre</strong><StatusPill tone="amber">3 offres reçues</StatusPill></div>
          <p>Provisions · Lomé, Bè-Kpota</p>
          <span className="request-card-meta">Publiée le 30 novembre</span>
        </button>
        <button className="request-list-card" type="button" onClick={() => navigate("clientTracking")}>
          <div className="card-title-row"><strong>Visite de la maison familiale</strong><StatusPill>Terminée</StatusPill></div>
          <p>Maison vide · Lomé</p>
          <span className="request-card-meta">Clôturée le 12 novembre</span>
        </button>
      </div>
      <Button variant="accent" className="full-width" onClick={() => navigate("requestTypes")}><Icon name="plus" size={17} />Nouvelle demande</Button>
    </>;
  }

  if (screen === "clientMessages" || screen === "providerMessages") {
    return <>
      <PageHeading title="Messages" onBack={() => navigate(isClient ? "clientHome" : "providerHome")} />
      <div className="conversation-list">{conversations.map((conversation) => <button className="conversation-row" key={conversation.name} type="button" onClick={() => navigate(chat)}>
        <span className="conversation-avatar">{conversation.initial}</span>
        <span className="conversation-copy"><strong>{conversation.name}</strong><small>{conversation.detail}</small></span>
        <span className="conversation-meta"><time>{conversation.time}</time>{conversation.unread && <i aria-label="Message non lu" />}</span>
      </button>)}</div>
    </>;
  }

  if (screen === "clientProfile" || screen === "providerProfile") {
    const name = isClient ? "Akouvi Mensah" : "Koffi Amégan";
    return <>
      <PageHeading title="Profil" onBack={() => navigate(home)} />
      <Card className="profile-summary">
        <span className="profile-avatar">{isClient ? "A" : "K"}</span>
        <div><strong>{name}</strong><small>{isClient ? "Client · Lomé, Togo" : "Intervenant · Livreur"}</small></div>
        {!isClient && <StatusPill>Compte vérifié</StatusPill>}
      </Card>
      <h2 className="section-label">MON COMPTE</h2>
      <div className="profile-menu">
        <button type="button" className="profile-menu-row" onClick={() => notify("La modification du profil sera reliée à l’API.")}><Icon name="person" /><span>Mes informations</span><Icon name="chevron" size={17} /></button>
        {!isClient && <button type="button" className="profile-menu-row" onClick={() => navigate("providerStatus")}><Icon name="shield" /><span>Mon dossier intervenant</span><Icon name="chevron" size={17} /></button>}
        <button type="button" className="profile-menu-row" onClick={() => navigate("notifications")}><Icon name="bell" /><span>Notifications</span><Icon name="chevron" size={17} /></button>
        <button type="button" className="profile-menu-row" onClick={() => navigate("privacy")}><Icon name="shield" /><span>Sécurité et confidentialité</span><Icon name="chevron" size={17} /></button>
        <button type="button" className="profile-menu-row" onClick={() => navigate("privacy")}><Icon name="database" /><span>Mes données et suppression</span><Icon name="chevron" size={17} /></button>
        <button type="button" className="profile-menu-row" onClick={() => navigate("offline")}><Icon name="alert" /><span>Aide et signalement</span><Icon name="chevron" size={17} /></button>
        <button type="button" className="profile-menu-row" onClick={() => notify("La déconnexion sera reliée à l’API.")}><Icon name="close" /><span>Me déconnecter</span><Icon name="chevron" size={17} /></button>
      </div>
      <p className="footnote">Vos coordonnées ne sont jamais visibles par les autres membres.</p>
    </>;
  }

  if (screen === "notifications") {
    const update = (key: keyof typeof notifications) => setNotifications((current) => ({ ...current, [key]: !current[key] }));
    return <>
      <PageHeading title="Notifications" onBack={() => navigate(profileScreen)} />
      <Card className="settings-group">
        <div className="settings-group-heading"><div><strong>Notifications push</strong><small>Sur cet appareil</small></div><button className={`switch${notifications.push ? " is-on" : ""}`} type="button" role="switch" aria-checked={notifications.push} aria-label="Notifications push" onClick={() => update("push")}><span /></button></div>
      </Card>
      <h2 className="section-label">M’AVERTIR POUR</h2>
      <Card className="settings-group">
        <ToggleRow label="Nouvelle offre reçue" checked={notifications.offers} onChange={() => update("offers")} />
        <ToggleRow label="Étape de mission déclarée" checked={notifications.stages} onChange={() => update("stages")} />
        <ToggleRow label="Nouveau message" checked={notifications.messages} onChange={() => update("messages")} />
        <ToggleRow label="Paiement et litige" checked={notifications.payments} onChange={() => update("payments")} />
      </Card>
      <p className="notice-text">Aucune notification ne contient de coordonnées ou de contenu sensible. Vous pouvez les désactiver à tout moment.</p>
    </>;
  }

  if (screen === "privacy") {
    return <>
      <PageHeading title="Sécurité et confidentialité" onBack={() => navigate(profileScreen)} />
      <div className="privacy-intro"><span className="privacy-icon"><Icon name="shield" size={26} /></span><h2>Ici, vos coordonnées restent privées.</h2><p>Avant votre premier message, voici comment la plateforme protège vos échanges.</p></div>
      <div className="privacy-points">
        <Card><strong>Contacts masqués</strong><p>Les numéros, adresses e-mail et liens sont masqués dans les messages.</p></Card>
        <Card><strong>Appels dans l’application</strong><p>Échangez sans afficher votre numéro personnel.</p></Card>
        <Card><strong>Tentatives répétées</strong><p>Les coordonnées détectées sont bloquées et peuvent être signalées au responsable.</p></Card>
      </div>
      <Button className="full-width" onClick={() => navigate(home)}>J’ai compris</Button>
    </>;
  }

  if (screen === "offline") {
    return <>
      <PageHeading title="Mode hors connexion" onBack={() => navigate(profileScreen)} />
      <div className="offline-intro"><span className="offline-icon"><Icon name="wifi" size={28} /></span><h2>Vous êtes hors connexion</h2><p>Une partie de vos informations reste accessible. Elles se synchroniseront dès le retour du réseau.</p></div>
      <Card className="offline-list"><strong>Disponible sans réseau</strong><p>Missions consultées récemment</p><p>Étapes, preuves et reçus déjà chargés</p></Card>
      <Card className="offline-list offline-limited"><strong>Nécessite une connexion</strong><p>Chat et appels audio</p><p>Paiement et confirmation</p><p>Publier une demande</p></Card>
      <Button variant="outline" className="full-width" onClick={() => notify("Aucune connexion détectée. Réessayez lorsque le réseau sera disponible.")}>Réessayer la connexion</Button>
    </>;
  }

  return null;
}
