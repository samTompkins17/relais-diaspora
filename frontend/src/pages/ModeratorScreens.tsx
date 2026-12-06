import { useState } from "react";
import type { AppScreen, Navigate, Notify } from "../app-model";
import {
  Button,
  Card,
  Icon,
  ImagePlaceholder,
  PageHeading,
  StatusPill,
} from "../components/ui";

interface ModeratorScreensProps {
  screen: AppScreen;
  navigate: Navigate;
  notify: Notify;
}

const providerCases = [
  { name: "Koffi Amégan", details: "Livreur · inscrit le 30 nov.", status: "En attente" },
  { name: "Sena Pékéné", details: "Prestataire · inscrite le 29 nov.", status: "En attente" },
  { name: "Mawuli Dogbé", details: "Gardien · validé le 20 nov.", status: "Validé" },
];

const contactAlerts = [
  { name: "Koffi A.", type: "Numéro déguisé", score: "0,93", history: "3/7 j" },
  { name: "Akouvi M.", type: "E-mail", score: "0,81", history: "1/7 j" },
  { name: "Yao M.", type: "Contournement", score: "0,76", history: "1/7 j" },
  { name: "Essi K.", type: "Récidive 3/7 j", score: "0,95", history: "3/7 j" },
];

const disputeCases = [
  { title: "Provisions Tokoin", status: "Ouvert", reason: "Marchandise non livrée" },
  { title: "Colis pharmacie", status: "En examen", reason: "Non reçu après 72 h" },
];

export function ModeratorScreens({ screen, navigate, notify }: ModeratorScreensProps) {
  const [providerFilter, setProviderFilter] = useState("En attente");
  const [selectedProvider, setSelectedProvider] = useState(0);
  const [selectedAlert, setSelectedAlert] = useState(0);
  const [selectedDispute, setSelectedDispute] = useState(0);
  const [decisionNote, setDecisionNote] = useState("Preuves insuffisantes");
  const [resolvedDisputes, setResolvedDisputes] = useState<number[]>([]);

  if (screen === "moderatorHome") {
    return <div className="home-screen">
      <div className="home-greeting"><div><span>Bonjour Ama</span><small>Espace responsable</small></div><span className="home-notification" role="img" aria-label="Notifications"><Icon name="bell" size={20} /></span></div>
      <button className="metric-action" type="button" onClick={() => navigate("providers")}><div><strong>4</strong><span>À valider</span><small>Intervenants en attente</small></div><StatusPill tone="amber">À valider</StatusPill></button>
      <button className="metric-action" type="button" onClick={() => navigate("alerts")}><div><strong>7</strong><span>À examiner</span><small>Alertes de contact</small></div><StatusPill tone="amber">À examiner</StatusPill></button>
      <button className="metric-action" type="button" onClick={() => navigate("disputes")}><div><strong>2</strong><span>À trancher</span><small>Litiges ouverts</small></div><StatusPill tone="red">À trancher</StatusPill></button>
    </div>;
  }

  if (screen === "providers") {
    const filtered = providerCases.filter((item) => providerFilter === "Tous" || item.status === providerFilter);
    return <>
      <PageHeading title="Intervenants" onBack={() => navigate("moderatorHome")} />
      <div className="filter-tabs"><button type="button" className={providerFilter === "En attente" ? "selected" : ""} onClick={() => setProviderFilter("En attente")}>En attente</button><button type="button" className={providerFilter === "Validé" ? "selected" : ""} onClick={() => setProviderFilter("Validé")}>Validés</button><button type="button" className={providerFilter === "Tous" ? "selected" : ""} onClick={() => setProviderFilter("Tous")}>Tous</button></div>
      <div className="request-cards">{filtered.map((item) => {
        const index = providerCases.indexOf(item);
        return <button type="button" className="request-list-card" key={item.name} onClick={() => { setSelectedProvider(index); navigate("providerDetail"); }}><div className="card-title-row"><strong>{item.name}</strong><StatusPill tone={item.status === "Validé" ? "green" : "amber"}>{item.status}</StatusPill></div><p>{item.details}</p></button>;
      })}</div>
    </>;
  }

  if (screen === "providerDetail") {
    const profile = providerCases[selectedProvider];
    return <>
      <PageHeading title="Détail intervenant" onBack={() => navigate("providers")} />
      <Card><div className="card-title-row"><strong>{profile.name}</strong><StatusPill tone={profile.status === "Validé" ? "green" : "amber"}>{profile.status}</StatusPill></div><div className="summary-row"><span>Type</span><strong>{profile.details.split(" · ")[0]}</strong></div><div className="summary-row"><span>Pseudonyme</span><strong>Koffi A.</strong></div><div className="summary-row"><span>Inscrit le</span><strong>30 nov. 2026</strong></div></Card>
      <Card className="document-card"><h2>PIÈCE JUSTIFICATIVE FICTIVE</h2><ImagePlaceholder className="document-preview">piece_fictive.jpg</ImagePlaceholder></Card>
      <div className="action-stack"><Button className="full-width" onClick={() => { notify("Compte validé dans la démonstration."); navigate("providers"); }}>Valider le compte</Button><Button variant="danger" className="full-width" onClick={() => { notify("Motif de rejet à consigner côté serveur."); navigate("providers"); }}>Rejeter</Button></div>
    </>;
  }

  if (screen === "alerts") {
    return <>
      <PageHeading title="Alertes" onBack={() => navigate("moderatorHome")} />
      <div className="request-cards">{contactAlerts.map((item, index) => <button type="button" className="request-list-card" key={item.name} onClick={() => { setSelectedAlert(index); navigate("alertDetail"); }}><div className="card-title-row"><strong>{item.name}</strong><StatusPill tone={index === 0 || index === 3 ? "red" : "amber"}>{item.type}</StatusPill></div><p>Score {item.score} · il y a 12 min</p></button>)}</div>
    </>;
  }

  if (screen === "alertDetail") {
    const alert = contactAlerts[selectedAlert];
    return <>
      <PageHeading title="Détail alerte" onBack={() => navigate("alerts")} />
      <Card><h2>MESSAGE CONCERNÉ</h2><p className="reported-message">« Appelle-moi au [numéro masqué] »</p><StatusPill tone="red">Bloqué avant diffusion</StatusPill><div className="summary-row"><span>Type</span><strong>{alert.type.split(" ")[0]}</strong></div><div className="summary-row"><span>Score</span><strong>{alert.score}</strong></div><div className="summary-row"><span>Règles</span><strong>chiffres, séparateurs</strong></div><div className="summary-row"><span>Récidives</span><strong>{alert.history} jours</strong></div></Card>
      <div className="action-stack"><Button variant="danger" className="full-width" onClick={() => { notify("Restriction mise en attente de confirmation backend."); navigate("alerts"); }}>Restreindre le compte</Button><Button variant="outline" className="full-width" onClick={() => { notify("Alerte classée dans la démonstration."); navigate("alerts"); }}>Classer sans suite</Button></div>
    </>;
  }

  if (screen === "disputes") {
    return <>
      <PageHeading title="Litiges" onBack={() => navigate("moderatorHome")} />
      <div className="request-cards">{disputeCases.map((item, index) => <button type="button" className="request-list-card" key={item.title} onClick={() => { setSelectedDispute(index); navigate("disputeDetail"); }}><div className="card-title-row"><strong>{item.title}</strong><StatusPill tone={resolvedDisputes.includes(index) ? "green" : "amber"}>{resolvedDisputes.includes(index) ? "Tranché" : item.status}</StatusPill></div><p>Motif : {item.reason}</p><small>Fonds séquestrés</small></button>)}</div>
    </>;
  }

  if (screen === "disputeDetail") {
    const dispute = disputeCases[selectedDispute];
    function decide(resolution: "client" | "provider") {
      if (!decisionNote.trim()) {
        notify("Ajoutez une note avant de consigner la décision.");
        return;
      }
      setResolvedDisputes((current) => [...new Set([...current, selectedDispute])]);
      notify(`Décision de démonstration enregistrée : ${resolution === "client" ? "rembourser le client" : "verser à l’intervenant"}.`);
      navigate("disputes");
    }
    return <>
      <PageHeading title="Traitement du litige" onBack={() => navigate("disputes")} />
      <Card><div className="card-title-row"><strong>{dispute.title}</strong><StatusPill tone="red">Contestation</StatusPill></div><div className="summary-row"><span>Motif</span><strong>{dispute.reason}</strong></div><div className="summary-row"><span>Client</span><strong>Akouvi M.</strong></div><div className="summary-row"><span>Intervenant</span><strong>Koffi A.</strong></div><div className="summary-row"><span>Paiement</span><strong>Séquestré · 49 500 FCFA</strong></div></Card>
      <Card className="evidence-card"><h2>PREUVES ET CONFIRMATIONS</h2><div className="proof-grid"><ImagePlaceholder>Photo 14:12</ImagePlaceholder><ImagePlaceholder>Reçu</ImagePlaceholder></div><div className="summary-row"><span>Code de remise</span><strong>Non saisi</strong></div></Card>
      <div className="stack-form"><label className="field"><span>Note de décision</span><textarea value={decisionNote} onChange={(event) => setDecisionNote(event.target.value)} rows={2} required /></label><div className="action-stack"><Button type="button" variant="danger" className="full-width" onClick={() => decide("client")}>Rembourser le client</Button><Button type="button" className="full-width" onClick={() => decide("provider")}>Verser à l’intervenant</Button></div></div>
      <p className="footnote">Décision simulée uniquement. Le backend devra historiser chaque arbitrage.</p>
    </>;
  }

  return null;
}
