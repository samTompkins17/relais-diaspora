import { useState, type FormEvent } from "react";
import type { AppScreen, Navigate, Notify } from "../app-model";
import { redactContactDetails } from "../lib/contact-filter";
import { CallScreen } from "../components/CallScreen";
import { DigitCodeInput } from "../components/DigitCodeInput";
import {
  Button,
  Card,
  Field,
  Icon,
  ImagePlaceholder,
  PageHeading,
  StatusPill,
} from "../components/ui";

interface ProviderScreensProps {
  screen: AppScreen;
  navigate: Navigate;
  notify: Notify;
  clientDelivered: boolean;
  paymentClosed: boolean;
  confirmProviderPayout: () => void;
}

const publicRequests = [
  { title: "Courses de décembre", type: "Course", location: "Lomé, Bè-Kpota", deadline: "avant le 8 déc.", budget: "45 000 FCFA" },
  { title: "Provisions marché", type: "Course", location: "Lomé, Tokoin", deadline: "avant le 6 déc.", budget: "30 000 FCFA" },
  { title: "Colis pharmacie", type: "Course", location: "Lomé, Adidogomé", deadline: "avant le 5 déc.", budget: "12 000 FCFA" },
];

function ProviderChat({ navigate, notify }: { navigate: Navigate; notify: Notify }) {
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState<string[]>([]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) return;
    const filtered = redactContactDetails(message.trim());
    setSent((current) => [...current, filtered.text]);
    setMessage("");
    if (filtered.detected) notify("Message bloqué : coordonnées détectées. Alerte envoyée.");
  }

  return <div className="conversation-screen">
    <PageHeading title="Chat · Akouvi" onBack={() => navigate("providerMission")} aside={<button type="button" className="heading-action" aria-label="Appeler" onClick={() => navigate("providerCall")}><Icon name="phone" size={18} /></button>} />
    <div className="contact-reminder"><Icon name="shield" size={16} /><span>Rappel : numéros, e-mails et liens sont masqués. Les tentatives sont signalées au responsable.</span></div>
    <div className="chat-thread">
      <div className="chat-message chat-own">Merci Koffi ! Peux-tu m’envoyer le reçu ?</div>
      <div className="chat-message">Bonjour Akouvi, j’ai commencé les achats.</div>
      <div className="chat-message">Appelle-moi au [contact masqué]</div>
      {sent.map((text, index) => <div className="chat-message chat-own" key={`${index}-${text}`}>{text}</div>)}
      {sent.some((text) => text.includes("[contact masqué]")) && <div className="message-warning">Message bloqué : numéro détecté. Alerte envoyée</div>}
      <div className="receipt-attachment">Reçu ajouté dans les preuves de la mission.</div>
    </div>
    <form className="chat-compose" onSubmit={submit}>
      <label className="sr-only" htmlFor="provider-message">Message</label>
      <input id="provider-message" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Écrire un message" />
      <Button type="submit" className="send-button" aria-label="Envoyer"><Icon name="send" size={18} /></Button>
    </form>
  </div>;
}

export function ProviderScreens({
  screen,
  navigate,
  notify,
  clientDelivered,
  paymentClosed,
  confirmProviderPayout,
}: ProviderScreensProps) {
  const [fileName, setFileName] = useState("piece_fictive.jpg");
  const [workType, setWorkType] = useState("Livreur");
  const [verificationSubmitted, setVerificationSubmitted] = useState(false);
  const [offerPrice, setOfferPrice] = useState("4500");
  const [offerDelay, setOfferDelay] = useState("6");
  const [offerMessage, setOfferMessage] = useState("Je commence les achats demain à 8 h.");
  const [selectedRequest, setSelectedRequest] = useState(0);
  const [offerSent, setOfferSent] = useState(false);
  const [enRoute, setEnRoute] = useState(true);
  const [deliveryCode, setDeliveryCode] = useState("");
  const [codeAttempts, setCodeAttempts] = useState(0);
  const [otp, setOtp] = useState("");
  const [historyTab, setHistoryTab] = useState("Toutes");

  function submitOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const filtered = redactContactDetails(offerMessage);
    setOfferMessage(filtered.text);
    setOfferSent(true);
    if (filtered.detected) notify("Coordonnées masquées dans votre proposition.");
    else notify("Proposition enregistrée dans la démonstration.");
    navigate("providerOffers");
  }

  function submitDeliveryCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (codeAttempts >= 3) {
      notify("Le code est verrouillé après trois essais.");
      return;
    }
    if (deliveryCode.replace(/\D/g, "") !== "482916") {
      setCodeAttempts((attempts) => attempts + 1);
      notify("Code incorrect. Trois essais maximum.");
      return;
    }
    navigate("providerPayment");
    notify("Code validé. La remise attend la confirmation du client.");
  }

  if (screen === "providerVerification") {
    return <>
      <PageHeading title="Devenir intervenant" onBack={() => navigate("providerProfile")} />
      <p className="notice-text">Choisissez votre activité, puis transmettez une pièce justificative pour validation.</p>
      <h2 className="section-label">TYPE D’INTERVENANT</h2>
      <div className="provider-type-options">{["Livreur", "Prestataire", "Gardien"].map((type) => <button key={type} type="button" className={`provider-type-option${workType === type ? " is-selected" : ""}`} aria-pressed={workType === type} onClick={() => setWorkType(type)}>{type}</button>)}</div>
      <label className="upload-card verification-upload" htmlFor="verification-file"><Icon name="upload" size={21} /><strong>Ajouter une pièce justificative</strong><span>Photo ou PDF · 5 Mo maximum</span><input id="verification-file" type="file" accept="image/*,.pdf" onChange={(event) => setFileName(event.target.files?.[0]?.name ?? "piece_fictive.jpg")} /></label>
      <Card><div className="summary-row"><span>Fichier sélectionné</span><strong>{fileName}</strong></div><div className="summary-row"><span>Activité</span><strong>{workType}</strong></div></Card>
      <p className="notice-text">Vos informations sont vérifiées par un responsable avant l’accès aux demandes.</p>
      <Button className="full-width" onClick={() => { setVerificationSubmitted(true); navigate("providerStatus"); notify("Dossier fictif envoyé pour validation."); }}>Envoyer mon dossier</Button>
    </>;
  }

  if (screen === "providerStatus") {
    return <>
      <PageHeading title="Mon compte" onBack={() => navigate("providerProfile")} />
      <div className="provider-status-header"><span className="provider-status-icon"><Icon name="clock" size={24} /></span><h2>{verificationSubmitted ? "Dossier en cours de validation" : "Votre compte intervenant"}</h2><StatusPill tone="amber">En attente</StatusPill></div>
      <Card><div className="summary-row"><span>Type d’activité</span><strong>{workType}</strong></div><div className="summary-row"><span>Pièce justificative</span><strong>{fileName}</strong></div><div className="summary-row"><span>Statut</span><strong>En attente de validation</strong></div></Card>
      <p className="notice-text">Le responsable examinera votre dossier. Vous pourrez accéder aux demandes après validation.</p>
      <div className="action-stack"><Button variant="outline" className="full-width" onClick={() => navigate("providerVerification")}>Modifier mon dossier</Button><Button className="full-width" onClick={() => navigate("providerHome")}>Retour à l’accueil</Button></div>
    </>;
  }

  if (screen === "providerHome") {
    return <div className="home-screen">
      <div className="home-greeting"><div><span>Bonjour Koffi</span><small>12 nouvelles demandes</small></div><span className="home-notification" role="img" aria-label="Notifications"><Icon name="bell" size={20} /></span></div>
      <div className="provider-metrics"><Card><strong>12</strong><small>Disponibles</small></Card><Card><strong>2</strong><small>Propositions</small></Card><Card><strong>1</strong><small>En cours</small></Card></div>
      <Button variant="accent" className="full-width" onClick={() => navigate("availableRequests")}>Voir les demandes</Button>
      <section className="dashboard-section"><h2>MISSION EN COURS</h2><Card><div className="card-title-row"><strong>Provisions du mois · Lomé</strong><StatusPill tone="amber">En cours</StatusPill></div><p>Client : Akouvi M.</p><Button variant="plain" className="inline-action" onClick={() => navigate("providerMission")}>Ouvrir la mission <Icon name="chevron" size={15} /></Button></Card></section>
      <section className="dashboard-section"><h2>PROPOSITIONS</h2><Card><strong>Courses de décembre</strong><p>4 500 FCFA · en attente du client</p><Button variant="plain" className="inline-action" onClick={() => navigate("providerOffers")}>Voir mes propositions <Icon name="chevron" size={15} /></Button></Card></section>
    </div>;
  }

  if (screen === "availableRequests") {
    return <>
      <PageHeading title="Demandes disponibles" onBack={() => navigate("providerHome")} aside={<StatusPill>12</StatusPill>} />
      <div className="request-cards">{publicRequests.map((item, index) => <button type="button" className="request-list-card" key={item.title} onClick={() => { setSelectedRequest(index); navigate("requestDetail"); }}><div className="card-title-row"><strong>{item.title}</strong><StatusPill>{item.type}</StatusPill></div><p>{item.location} · {item.deadline}</p><strong>Budget {item.budget}</strong></button>)}</div>
    </>;
  }

  if (screen === "requestDetail") {
    const request = publicRequests[selectedRequest];
    return <>
      <PageHeading title="Détail de la demande" onBack={() => navigate("availableRequests")} />
      <Card><div className="card-title-row"><strong>{request.title}</strong><StatusPill>Course</StatusPill></div><div className="summary-row"><span>Lieu</span><strong>{request.location}</strong></div><div className="summary-row"><span>Budget plafond</span><strong>{request.budget}</strong></div><div className="summary-row"><span>Délai</span><strong>Avant le {request.deadline.replace("avant le ", "")}</strong></div></Card>
      <Card className="items-card"><h2>ARTICLES</h2><div className="item-row"><span>Riz 5 kg</span><strong>× 2</strong></div><div className="item-row"><span>Huile d’arachide 1 L</span><strong>× 4</strong></div><div className="item-row"><span>Tomates (cagette)</span><strong>× 1</strong></div></Card>
      <p className="notice-text">Le client reste anonyme jusqu’au choix.</p>
      <Button variant="accent" className="full-width" onClick={() => navigate("offerForm")}>Faire une proposition</Button>
    </>;
  }

  if (screen === "offerForm") {
    return <>
      <PageHeading title="Ma proposition" onBack={() => navigate("requestDetail")} />
      <form className="stack-form" onSubmit={submitOffer}>
        <Field id="offer-price" label="Prix proposé (FCFA)" type="number" min="1" value={offerPrice} onChange={(event) => setOfferPrice(event.target.value)} required />
        <Field id="offer-delay" label="Délai d’exécution (heures)" type="number" min="1" value={offerDelay} onChange={(event) => setOfferDelay(event.target.value)} required />
        <div className="field"><label htmlFor="offer-message">Message au client</label><textarea id="offer-message" value={offerMessage} onChange={(event) => setOfferMessage(event.target.value)} rows={3} /></div>
        <p className="notice-text">Évitez tout numéro ou lien : ils sont masqués.</p>
        <Button type="submit" className="full-width">Envoyer la proposition</Button>
      </form>
    </>;
  }

  if (screen === "providerOffers") {
    return <>
      <PageHeading title="Mes propositions" onBack={() => navigate("providerHome")} />
      <div className="request-cards">
        <Card><div className="card-title-row"><strong>Courses de décembre</strong><StatusPill>Acceptée</StatusPill></div><p>4 500 FCFA · 6 h</p></Card>
        <Card><div className="card-title-row"><strong>Provisions marché</strong><StatusPill tone="amber">En attente</StatusPill></div><p>3 000 FCFA · 4 h</p></Card>
        <Card><div className="card-title-row"><strong>Colis pharmacie</strong><StatusPill tone="red">Refusée</StatusPill></div><p>1 500 FCFA · 2 h</p></Card>
        {offerSent && <Card><div className="card-title-row"><strong>{publicRequests[selectedRequest].title}</strong><StatusPill tone="amber">En attente</StatusPill></div><p>{Number(offerPrice).toLocaleString("fr-FR")} FCFA · {offerDelay} h</p></Card>}
      </div>
    </>;
  }

  if (screen === "providerMission") {
    return <>
      <PageHeading title="Mission attribuée" onBack={() => navigate("providerHome")} />
      <Card><div className="card-title-row"><strong>Provisions du mois · Lomé</strong><StatusPill tone="amber">En cours</StatusPill></div><div className="summary-row"><span>Client</span><strong>Akouvi M.</strong></div><div className="summary-row"><span>Ma rémunération</span><strong>4 500 FCFA</strong></div><div className="summary-row"><span>Paiement</span><strong>Séquestré</strong></div></Card>
      <div className="action-stack"><Button variant="accent" className="full-width" onClick={() => navigate("providerTracking")}>Déclarer les étapes</Button><Button variant="outline" className="full-width" onClick={() => navigate("providerPayment")}>Suivi du paiement</Button><div className="button-pair"><Button variant="outline" onClick={() => navigate("providerChat")}>Chat</Button><Button variant="outline" onClick={() => navigate("providerCall")}>Appel</Button></div></div>
    </>;
  }

  if (screen === "providerChat") return <ProviderChat navigate={navigate} notify={notify} />;
  if (screen === "providerCall") return <CallScreen name="Akouvi M." initial="A" onHangup={() => navigate("providerMission")} onMessages={() => navigate("providerChat")} />;

  if (screen === "providerTracking") {
    return <>
      <PageHeading title="Suivi de la mission" onBack={() => navigate("providerMission")} />
      <ol className="tracking-timeline compact-timeline">
        <li className="timeline-complete"><span className="timeline-dot" /><div><strong>Attribuée</strong><small>30 nov.</small></div></li>
        <li className="timeline-complete"><span className="timeline-dot" /><div><strong>En cours</strong><small>1 déc., 08:05</small></div></li>
        <li className="timeline-complete"><span className="timeline-dot" /><div><strong>Preuve déposée</strong><small>1 déc., 14:12</small></div></li>
        <li className={enRoute ? "timeline-current" : ""}><span className="timeline-dot" /><div><strong>En route</strong><small>{enRoute ? "Étape à déclarer maintenant" : "Étape déclarée"}</small></div></li>
        <li className={clientDelivered ? "timeline-complete" : ""}><span className="timeline-dot" /><div><strong>Livrée</strong></div></li>
      </ol>
      <div className="action-stack"><Button variant="accent" className="full-width" onClick={() => { setEnRoute(true); notify("Étape « En route » déclarée dans la démonstration."); }}>Déclarer « En route »</Button><Button variant="outline" className="full-width" onClick={() => navigate("evidence")}>Ajouter des preuves</Button><Button className="full-width" onClick={() => navigate("providerDeliveryCode")}>Déclarer la livraison</Button></div>
    </>;
  }

  if (screen === "evidence") {
    return <>
      <PageHeading title="Ajout des preuves" onBack={() => navigate("providerTracking")} />
      <label className="upload-card" htmlFor="evidence-photo"><Icon name="camera" size={22} /><strong>Prendre une photo</strong><span>Date ajoutée automatiquement</span><input id="evidence-photo" type="file" accept="image/*" capture="environment" /></label>
      <div className="proof-grid"><ImagePlaceholder>Marché</ImagePlaceholder><ImagePlaceholder>Articles</ImagePlaceholder></div>
      <Card className="receipt-proof"><strong>Reçu d’achat</strong><ImagePlaceholder>Reçu · 41 200 FCFA</ImagePlaceholder></Card>
      <Button className="full-width" onClick={() => { navigate("providerTracking"); notify("Preuves ajoutées à la démonstration."); }}>Envoyer les preuves</Button>
    </>;
  }

  if (screen === "providerDeliveryCode") {
    return <>
      <PageHeading title="Code de remise" onBack={() => navigate("providerTracking")} />
      <Card className="instruction-card"><p>Demandez au destinataire le code à usage unique, puis saisissez-le pour prouver la remise.</p></Card>
      <form className="stack-form" onSubmit={submitDeliveryCode}><DigitCodeInput id="delivery-code-provider" label="Code à 6 chiffres" value={deliveryCode} onChange={setDeliveryCode} hint={`${3 - codeAttempts} essai(s) restant(s).`} /><Button type="submit" className="full-width" disabled={codeAttempts >= 3}>Valider le code</Button></form>
    </>;
  }

  if (screen === "providerPayment") {
    return <>
      <PageHeading title="Suivi du paiement" onBack={() => navigate("providerMission")} />
      <Card className="payment-total"><span>Rémunération</span><strong className="total-amount">4 500 FCFA</strong><StatusPill tone={paymentClosed ? "green" : clientDelivered ? "amber" : "muted"}>{paymentClosed ? "Clôturé" : clientDelivered ? "Attente confirmation" : "Séquestré"}</StatusPill></Card>
      <ol className="payment-steps compact-payment"><li className="step-complete"><span className="step-marker" /><div><strong>Séquestré</strong><p>Fonds bloqués</p></div></li><li className={clientDelivered ? "step-complete" : ""}><span className="step-marker" /><div><strong>Versement envoyé</strong><p>Le client a validé la remise</p></div></li><li className={!paymentClosed ? "step-current" : "step-complete"}><span className="step-marker" /><div><strong>Attente confirmation</strong><p>Vérifiez votre compte</p></div></li><li className={paymentClosed ? "step-complete" : ""}><span className="step-marker" /><div><strong>Clôturé</strong></div></li></ol>
      <form className="stack-form" onSubmit={(event) => { event.preventDefault(); if (!clientDelivered) { notify("La confirmation client est requise avant le versement."); return; } if (otp.replace(/\D/g, "") !== "654321") { notify("Code OTP incorrect."); return; } confirmProviderPayout(); }}>
        <DigitCodeInput id="provider-otp" label="Code OTP de confirmation" value={otp} onChange={setOtp} />
        <Button type="submit" className="full-width" disabled={paymentClosed || !clientDelivered}>{paymentClosed ? "Versement confirmé" : "Je confirme avoir reçu"}</Button>
      </form>
      <p className="footnote">Non reçu après 72 h ? Un responsable tranche le litige.</p>
    </>;
  }

  if (screen === "providerHistory") {
    const history = [
      { title: "Provisions du mois", detail: "45 700 FCFA · 2 déc.", status: "Clôturée" },
      { title: "Courses marché Tokoin", detail: "Montant contesté", status: "En litige" },
      { title: "Livraison pharmacie", detail: "Annulée par le client", status: "Annulée" },
    ];
    return <>
      <PageHeading title="Historique" onBack={() => navigate("providerHome")} />
      <div className="history-list">{historyTab === "Toutes" ? history.map((item) => <Card key={item.title}><div className="card-title-row"><strong>{item.title}</strong><StatusPill tone={item.status === "En litige" ? "red" : item.status === "Clôturée" ? "green" : "amber"}>{item.status}</StatusPill></div><p>{item.detail}</p></Card>) : history.filter((item) => item.status === historyTab).map((item) => <Card key={item.title}><div className="card-title-row"><strong>{item.title}</strong><StatusPill>{item.status}</StatusPill></div><p>{item.detail}</p></Card>)}</div>
      <div className="filter-tabs">{["Toutes", "Clôturée", "En litige", "Annulée"].map((item) => <button type="button" className={historyTab === item ? "selected" : ""} key={item} onClick={() => setHistoryTab(item)}>{item}</button>)}</div>
    </>;
  }

  return null;
}
