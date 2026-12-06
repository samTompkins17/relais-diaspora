import { useState, type FormEvent } from "react";
import type { AppScreen, Navigate, Notify } from "../app-model";
import { Button, Card, Field, Icon, PageHeading, StatusPill } from "../components/ui";

interface AdminScreensProps {
  screen: AppScreen;
  navigate: Navigate;
  notify: Notify;
}

const demoUsers = [
  { name: "Akouvi Mensah", role: "Client", initial: "A" },
  { name: "Koffi Amégan", role: "Intervenant", initial: "K" },
  { name: "Ama Kossi", role: "Responsable", initial: "A" },
  { name: "Admin Relais", role: "Administrateur", initial: "R" },
];

export function AdminScreens({ screen, navigate, notify }: AdminScreensProps) {
  const [selectedUser, setSelectedUser] = useState("Ama Kossi");
  const [selectedRole, setSelectedRole] = useState("Responsable");
  const [roleBackScreen, setRoleBackScreen] = useState<AppScreen>("adminHome");
  const [search, setSearch] = useState("");
  const [detectionEnabled, setDetectionEnabled] = useState(true);
  const [settings, setSettings] = useState({ detections: "3", window: "7", disputeHours: "72", blockScore: "0,80", alertScore: "0,70" });
  const filteredUsers = demoUsers.filter((user) => `${user.name} ${user.role}`.toLowerCase().includes(search.toLowerCase()));

  if (screen === "adminHome") {
    return <div className="admin-home">
      <PageHeading title="Administration" />
      <button className="admin-option-card" type="button" onClick={() => navigate("adminUsers")}><span className="admin-option-icon"><Icon name="users" /></span><span className="admin-option-copy"><strong>Utilisateurs</strong><span>128 comptes inscrits</span></span><Icon name="chevron" size={17} /></button>
      <button className="admin-option-card" type="button" onClick={() => { setRoleBackScreen("adminHome"); navigate("adminRoles"); }}><span className="admin-option-icon"><Icon name="role" /></span><span className="admin-option-copy"><strong>Rôles</strong><span>4 rôles disponibles</span></span><Icon name="chevron" size={17} /></button>
      <button className="admin-option-card" type="button" onClick={() => navigate("adminSettings")}><span className="admin-option-icon"><Icon name="settings" /></span><span className="admin-option-copy"><strong>Paramètres</strong><span>Seuils et délais</span></span><Icon name="chevron" size={17} /></button>
      <button className="admin-option-card" type="button" onClick={() => navigate("initialData")}><span className="admin-option-icon"><Icon name="database" /></span><span className="admin-option-copy"><strong>Données initiales</strong><span>Catégories, villes, démonstration</span></span><Icon name="chevron" size={17} /></button>
    </div>;
  }

  if (screen === "adminUsers") {
    return <>
      <PageHeading title="Utilisateurs" onBack={() => navigate("adminHome")} />
      <div className="search-field"><Icon name="search" size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Rechercher un utilisateur" aria-label="Rechercher un utilisateur" /></div>
      <div className="request-cards">{filteredUsers.map((user) => <button type="button" className="user-list-card" key={user.name} onClick={() => { setSelectedUser(user.name); setSelectedRole(user.role); setRoleBackScreen("adminUsers"); navigate("adminRoles"); }}><span className="user-avatar">{user.initial}</span><span className="user-list-copy"><strong>{user.name}</strong></span><StatusPill tone="muted">{user.role}</StatusPill><Icon name="chevron" size={17} /></button>)}</div>
    </>;
  }

  if (screen === "adminRoles") {
    const user = demoUsers.find((item) => item.name === selectedUser) ?? demoUsers[0];
    const roles = ["Client", "Intervenant", "Responsable", "Administrateur"];
    return <>
      <PageHeading title="Modifier un rôle" onBack={() => navigate(roleBackScreen)} />
      <Card className="role-user-card"><span className="user-avatar">{user.initial}</span><div><strong>{user.name}</strong><small>Rôle actuel : {user.role}</small></div></Card>
      <form className="stack-form" onSubmit={(event: FormEvent<HTMLFormElement>) => { event.preventDefault(); notify(`Rôle ${selectedRole} attribué à ${selectedUser} dans la démonstration.`); }}>
        <h2 className="section-label">CHOISIR UN RÔLE</h2>
        <div className="role-options">{roles.map((role) => <button type="button" className={`role-option-card${selectedRole === role ? " is-selected" : ""}`} key={role} aria-pressed={selectedRole === role} onClick={() => setSelectedRole(role)}><span className="role-radio" /><span><strong>{role}</strong><small>{role === "Responsable" ? "Gère les alertes et les litiges" : role === "Administrateur" ? "Gère les utilisateurs et paramètres" : role === "Intervenant" ? "Réalise les missions" : "Publie et suit des demandes"}</small></span></button>)}</div>
        <p className="notice-text">Le rôle détermine les droits : le responsable gère litiges et alertes, pas les paramètres.</p>
        <Button type="submit" className="full-width">Enregistrer le rôle</Button>
      </form>
    </>;
  }

  if (screen === "adminSettings") {
    return <>
      <PageHeading title="Paramètres" onBack={() => navigate("adminHome")} />
      <form className="stack-form" onSubmit={(event) => { event.preventDefault(); notify("Paramètres enregistrés dans la démonstration."); }}>
        <Card className="admin-setting-group"><h2 className="section-label">PROTECTION DES CONTACTS</h2><div className="admin-setting-toggle"><span><strong>Détection des contacts</strong><small>Masquer les coordonnées dans les échanges</small></span><button className={`switch${detectionEnabled ? " is-on" : ""}`} type="button" role="switch" aria-checked={detectionEnabled} aria-label="Détection des contacts" onClick={() => setDetectionEnabled((enabled) => !enabled)}><span /></button></div>
          <Field id="block-score" label="Seuil de masquage" type="number" min="0" max="1" step="0.01" value={settings.blockScore.replace(",", ".")} onChange={(event) => setSettings({ ...settings, blockScore: event.target.value.replace(".", ",") })} required />
          <Field id="alert-score" label="Seuil d’alerte" type="number" min="0" max="1" step="0.01" value={settings.alertScore.replace(",", ".")} onChange={(event) => setSettings({ ...settings, alertScore: event.target.value.replace(".", ",") })} required />
          <Field id="detection-count" label="Seuil de récidive" type="number" min="1" value={settings.detections} onChange={(event) => setSettings({ ...settings, detections: event.target.value })} required />
          <Field id="detection-window" label="Fenêtre de récidive (jours)" type="number" min="1" value={settings.window} onChange={(event) => setSettings({ ...settings, window: event.target.value })} required />
        </Card>
        <Card className="admin-setting-group"><h2 className="section-label">PAIEMENT ET LITIGES</h2>
          <Field id="dispute-delay" label="Délai avant litige (heures)" type="number" min="1" value={settings.disputeHours} onChange={(event) => setSettings({ ...settings, disputeHours: event.target.value })} required />
        </Card>
        <Button type="button" variant="outline" className="full-width" onClick={() => navigate("initialData")}>Données initiales <Icon name="chevron" size={16} /></Button>
        <Button type="submit" className="full-width">Enregistrer</Button>
      </form>
    </>;
  }

  if (screen === "initialData") {
    function reset(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      notify("Réinitialisation simulée. Aucune donnée serveur n’a été modifiée.");
    }
    return <>
      <PageHeading title="Données initiales" onBack={() => navigate("adminHome")} />
      <Card><div className="summary-row"><span>Catégories de services</span><strong>8</strong></div><div className="summary-row"><span>Villes du Togo</span><strong>12</strong></div><div className="summary-row"><span>Types d’intervenants</span><strong>3</strong></div></Card>
      <Card><div className="summary-row"><span>Comptes de démonstration</span><strong>4</strong></div><div className="summary-row"><span>Corpus de détection</span><strong>60 messages</strong></div></Card>
      <form className="action-stack" onSubmit={reset}><Button type="submit" variant="danger" className="full-width">Réinitialiser les données</Button><Button type="button" className="full-width" onClick={() => navigate("adminHome")}>Retour</Button></form>
    </>;
  }

  return null;
}
