import { useState, type FormEvent } from "react";
import type { AppScreen, Navigate, Notify } from "../app-model";
import type { RequestType } from "../api/types";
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

interface ClientScreensProps {
  screen: AppScreen;
  navigate: Navigate;
  notify: Notify;
  paymentInitiated: boolean;
  clientDelivered: boolean;
  paymentClosed: boolean;
  startPayment: () => void;
  confirmDelivery: () => void;
}

interface ShoppingItem {
  label: string;
  quantity: number;
}

const offers = [
  { name: "Koffi A.", price: "4 500", delay: "6 h", rating: "4,8", missions: "42 missions", note: "Je commence les achats demain à 8 h." },
  { name: "Yao M.", price: "5 000", delay: "4 h", rating: "4,6", missions: "31 missions", note: "Je connais bien le marché du quartier." },
  { name: "Essi K.", price: "3 800", delay: "12 h", rating: "4,3", missions: "18 missions", note: "Je peux m’en occuper cette semaine." },
];

function Total({ children }: { children: string }) {
  return <strong className="total-amount">{children}</strong>;
}

function MessageThread({
  isProvider,
  notify,
  navigate,
}: {
  isProvider: boolean;
  notify: Notify;
  navigate: Navigate;
}) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<Array<{ text: string; own: boolean }>>(
    isProvider
      ? [
          { text: "Merci Koffi ! Peux-tu m’envoyer le reçu ?", own: false },
          { text: "Bonjour Akouvi, j’ai commencé les achats.", own: true },
          { text: "Appelle-moi au [contact masqué]", own: true },
          { text: "Reçu ajouté dans les preuves de la mission.", own: false },
        ]
      : [
          { text: "Bonjour Akouvi, j’ai commencé les achats au marché.", own: false },
          { text: "Merci Koffi ! Peux-tu m’envoyer le reçu ?", own: true },
          { text: "Donne-moi ton WhatsApp : [contact masqué]", own: true },
          { text: "Reçu ajouté dans les preuves de la mission.", own: false },
        ],
  );
  const contactWasDetected = messages.some((item) => item.text.includes("[contact masqué]"));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!message.trim()) return;
    const result = redactContactDetails(message.trim());
    setMessages((current) => [...current, { text: result.text, own: true }]);
    setMessage("");
    if (result.detected) {
      notify("Coordonnées masquées. Une alerte sera transmise au responsable.");
    }
  }

  return <div className="conversation-screen">
    <PageHeading title={`Chat · ${isProvider ? "Akouvi" : "Koffi"}`} onBack={() => navigate(isProvider ? "providerMission" : "clientMission")} aside={<button type="button" className="heading-action" aria-label="Appeler" onClick={() => navigate(isProvider ? "providerCall" : "clientCall")}><Icon name="phone" size={18} /></button>} />
    <div className="contact-reminder"><Icon name="shield" size={16} /><span>Rappel : numéros, e-mails et liens sont masqués. Les tentatives sont signalées au responsable.</span></div>
    <div className="chat-thread">
      {messages.map((item, index) => <div key={`${index}-${item.text}`} className={`chat-message${item.own ? " chat-own" : ""}`}>{item.text}</div>)}
      {contactWasDetected && <div className="message-warning">Message modifié : coordonnées interdites</div>}
    </div>
    <div className="receipt-attachment">Reçu ajouté dans les preuves de la mission.</div>
    <form className="chat-compose" onSubmit={submit}>
      <label className="sr-only" htmlFor={`${isProvider ? "provider" : "client"}-message`}>Message</label>
      <input id={`${isProvider ? "provider" : "client"}-message`} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Écrire un message" />
      <Button type="submit" className="send-button" aria-label="Envoyer"><Icon name="send" size={18} /></Button>
    </form>
  </div>;
}

export function ClientScreens({
  screen,
  navigate,
  notify,
  paymentInitiated,
  clientDelivered,
  paymentClosed,
  startPayment,
  confirmDelivery,
}: ClientScreensProps) {
  const [requestType, setRequestType] = useState<RequestType>("course");
  const [items, setItems] = useState<ShoppingItem[]>([
    { label: "Riz 5 kg", quantity: 2 },
    { label: "Huile d’arachide 1 L", quantity: 4 },
    { label: "Tomates (cagette)", quantity: 1 },
  ]);
  const [newItem, setNewItem] = useState("");
  const [budget, setBudget] = useState("45000");
  const [location, setLocation] = useState("Lomé, Bè-Kpota");
  const [deadline, setDeadline] = useState("2026-12-08");
  const [requestDetails, setRequestDetails] = useState({
    title: "Rendez-vous médical",
    description: "Aider un proche à effectuer ses démarches.",
    category: "Démarches",
    address: "Lomé, Bè-Kpota",
    startDate: "2026-12-08",
    endDate: "2026-12-15",
    milestone: "Préparation du chantier",
  });
  const [deliveryCode, setDeliveryCode] = useState("");
  const [codeAttempts, setCodeAttempts] = useState(0);
  const [alertedInvalidCode, setAlertedInvalidCode] = useState(false);
  const [selectedOffer, setSelectedOffer] = useState(0);

  function selectRequestType(type: RequestType) {
    setRequestType(type);
    setRequestDetails((current) => ({
      ...current,
      title: type === "service" ? "Rendez-vous médical" : type === "maison" ? "Maison familiale" : "Rénovation cuisine",
    }));
    navigate("courseForm");
  }

  function continueToReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate("requestReview");
  }

  function publishRequest() {
    navigate("offersList");
    notify("Demande publiée dans la démonstration.");
  }

  function addItem() {
    if (!newItem.trim()) return;
    setItems((current) => [...current, { label: newItem.trim(), quantity: 1 }]);
    setNewItem("");
  }

  function submitDeliveryCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!paymentInitiated) {
      notify("Le paiement doit être placé en séquestre avant la confirmation.");
      navigate("payment");
      return;
    }
    if (codeAttempts >= 3) {
      notify("Le code est verrouillé après trois essais.");
      return;
    }
    if (deliveryCode.replace(/\D/g, "") !== "482916") {
      setCodeAttempts((attempts) => attempts + 1);
      setAlertedInvalidCode(true);
      notify("Code incorrect. Trois essais maximum.");
      return;
    }
    confirmDelivery();
    navigate("receipt");
  }

  if (screen === "clientHome") {
    return <div className="home-screen">
      <div className="home-greeting"><div><span>Bonjour Akouvi</span><small>Lomé, Togo</small></div><span className="home-notification" role="img" aria-label="Notifications"><Icon name="bell" size={20} /></span></div>
      <Button variant="accent" className="full-width new-request-button" onClick={() => navigate("requestTypes")}><Icon name="plus" size={18} />Nouvelle demande</Button>
      <section className="dashboard-section"><h2>MISSION EN COURS</h2><Card><div className="card-title-row"><strong>Provisions du mois · Lomé</strong><StatusPill tone="amber">En route</StatusPill></div><p>Koffi A. · livraison prévue demain</p><Button variant="plain" className="inline-action" onClick={() => navigate("clientTracking")}>Suivre la mission <Icon name="chevron" size={15} /></Button></Card></section>
      <section className="dashboard-section"><h2>DEMANDE PUBLIÉE</h2><Card><div className="card-title-row"><strong>Courses de décembre</strong><StatusPill>3 offres reçues</StatusPill></div><Button variant="plain" className="inline-action" onClick={() => navigate("offersList")}>Voir et comparer les offres <Icon name="chevron" size={15} /></Button></Card></section>
      <section className="dashboard-section"><h2>HISTORIQUE</h2><Card><div className="card-title-row"><strong>Visite de la maison familiale</strong><span>18 000 FCFA</span></div><p>Clôturée le 12 nov.</p></Card></section>
    </div>;
  }

  if (screen === "requestTypes") {
    const types: Array<{ type: RequestType; title: string; detail: string }> = [
      { type: "course", title: "Courses", detail: "Provisions, achats, livraison" },
      { type: "service", title: "Services", detail: "Rendez-vous, démarches" },
      { type: "maison", title: "Maisons vides", detail: "Veiller sur une maison" },
      { type: "construction", title: "Construction", detail: "Suivi de chantier" },
    ];
    return <>
      <PageHeading title="Type de demande" onBack={() => navigate("clientHome")} />
      <div className="select-type-list">{types.map((item) => <button type="button" className="type-option" key={item.type} onClick={() => selectRequestType(item.type)}><strong>{item.title}</strong><span>{item.detail}</span></button>)}</div>
      <p className="footnote">Un seul moteur de demandes : seuls quelques champs changent.</p>
    </>;
  }

  if (screen === "courseForm") {
    const typeTitle: Record<RequestType, string> = { course: "Formulaire de courses", service: "Formulaire de services", maison: "Formulaire de maison", construction: "Formulaire de construction" };
    return <>
      <PageHeading title={typeTitle[requestType]} onBack={() => navigate("requestTypes")} />
      <form className="stack-form" onSubmit={continueToReview}>
        {requestType === "course" && <div className="field">
          <label>ARTICLES</label>
          <div className="item-list">{items.map((item, index) => <div className="item-row" key={`${item.label}-${index}`}><span>{item.label}</span><strong>× {item.quantity}</strong></div>)}</div>
          <div className="add-item-row"><input aria-label="Nouvel article" placeholder="Ajouter un article" value={newItem} onChange={(event) => setNewItem(event.target.value)} /><button type="button" onClick={addItem}>Ajouter</button></div>
        </div>}
        {requestType !== "course" && <>
          <Field id="request-title" label={requestType === "service" ? "Service demandé" : requestType === "maison" ? "Nom du logement" : "Projet"} value={requestDetails.title} onChange={(event) => setRequestDetails({ ...requestDetails, title: event.target.value })} required />
          <div className="field"><label htmlFor="request-description">Description</label><textarea id="request-description" value={requestDetails.description} onChange={(event) => setRequestDetails({ ...requestDetails, description: event.target.value })} required /></div>
        </>}
        <Field id="budget" label={`${requestType === "construction" ? "Budget estimatif" : "Budget plafond"} (FCFA)`} value={budget} min="1" type="number" onChange={(event) => setBudget(event.target.value)} required />
        {requestType === "service" && <Field id="service-category" label="Catégorie" value={requestDetails.category} onChange={(event) => setRequestDetails({ ...requestDetails, category: event.target.value })} required />}
        {requestType === "maison"
          ? <Field id="home-address" label="Adresse du logement" value={requestDetails.address} onChange={(event) => setRequestDetails({ ...requestDetails, address: event.target.value })} required hint="Masquée aux intervenants avant sélection de l’offre." />
          : <Field id="request-location" label="Lieu de livraison" value={location} onChange={(event) => setLocation(event.target.value)} required />}
        {requestType === "maison" && <><Field id="start-date" label="Date de début" type="date" value={requestDetails.startDate} onChange={(event) => setRequestDetails({ ...requestDetails, startDate: event.target.value })} required /><Field id="end-date" label="Date de fin" type="date" value={requestDetails.endDate} onChange={(event) => setRequestDetails({ ...requestDetails, endDate: event.target.value })} required /></>}
        {(requestType === "course" || requestType === "service") && <Field id="deadline" label={requestType === "service" ? "Date du rendez-vous" : "Délai souhaité"} type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} required />}
        {requestType === "construction" && <div className="field"><label htmlFor="milestone-name">Jalons du projet</label><input id="milestone-name" value={requestDetails.milestone} onChange={(event) => setRequestDetails({ ...requestDetails, milestone: event.target.value })} required /><Button type="button" variant="outline" onClick={() => notify("Un jalon peut être ajouté à l’intégration API.")}>Ajouter un jalon</Button></div>}
        <Button type="submit" className="full-width">Continuer</Button>
      </form>
    </>;
  }

  if (screen === "requestReview") {
    const totalQuantity = items.reduce((total, item) => total + item.quantity, 0);
    const typeName: Record<RequestType, string> = { course: "Courses", service: "Services", maison: "Maison", construction: "Construction" };
    return <>
      <PageHeading title="Récapitulatif" onBack={() => navigate("courseForm")} />
      <Card className="summary-card">
        <div className="summary-row"><span>Type</span><strong>{typeName[requestType]}</strong></div>
        {requestType !== "course" && <div className="summary-row"><span>Demande</span><strong>{requestDetails.title}</strong></div>}
        {requestType === "course" && <div className="summary-row"><span>Articles</span><strong>{items.length} lignes · {totalQuantity} unités</strong></div>}
        {requestType === "service" && <div className="summary-row"><span>Catégorie</span><strong>{requestDetails.category}</strong></div>}
        {requestType === "maison" && <>
          <div className="summary-row"><span>Adresse</span><strong>{requestDetails.address}</strong></div>
          <div className="summary-row"><span>Période</span><strong>Du {requestDetails.startDate} au {requestDetails.endDate}</strong></div>
        </>}
        {requestType === "construction" && <div className="summary-row"><span>Jalon</span><strong>{requestDetails.milestone}</strong></div>}
        <div className="summary-row"><span>Budget plafond</span><strong>{Number(budget).toLocaleString("fr-FR")} FCFA</strong></div>
        {requestType !== "maison" && <div className="summary-row"><span>Lieu</span><strong>{location}</strong></div>}
        {(requestType === "course" || requestType === "service") && <div className="summary-row"><span>Délai</span><strong>Avant le {new Date(`${deadline}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}</strong></div>}
      </Card>
      <p className="notice-text">Une fois publiée, la demande est visible des intervenants validés. Vos coordonnées ne leur sont jamais montrées.</p>
      <div className="action-stack"><Button variant="accent" className="full-width" onClick={publishRequest}>Publier la demande</Button><Button variant="outline" className="full-width" onClick={() => navigate("courseForm")}>Modifier</Button></div>
    </>;
  }

  if (screen === "offersList") {
    return <>
      <PageHeading title="Offres reçues" onBack={() => navigate("clientHome")} />
      <p className="eyebrow-label">COURSES DE DÉCEMBRE · 3 OFFRES</p>
      <div className="card-list">{offers.map((offer, index) => <button className="offer-row-card" type="button" key={offer.name} onClick={() => { setSelectedOffer(index); navigate("offerDetail"); }}><div className="card-title-row"><strong>{offer.name}</strong><strong>{offer.price} FCFA</strong></div><p>★ {offer.rating} · délai {offer.delay}</p><StatusPill>Compte validé</StatusPill></button>)}</div>
    </>;
  }

  if (screen === "offerDetail") {
    const offer = offers[selectedOffer];
    return <>
      <PageHeading title={`Offre de ${offer.name.split(" ")[0]}`} onBack={() => navigate("offersList")} />
      <Card className="offer-profile"><div className="card-title-row"><strong>{offer.name}</strong><StatusPill>Compte validé</StatusPill></div><p>Livreur · {offer.missions} · ★ {offer.rating}</p><div className="summary-row"><span>Prix proposé</span><strong>{offer.price} FCFA</strong></div><div className="summary-row"><span>Délai</span><strong>{offer.delay}</strong></div><div className="summary-row"><span>Total à séquestrer</span><strong>{(Number(offer.price.replace(" ", "")) + 45000).toLocaleString("fr-FR")} FCFA</strong></div><div className="quote-message">Message : « {offer.note} »</div></Card>
      <div className="action-stack"><Button variant="accent" className="full-width" onClick={() => { navigate("clientMission"); notify(`${offer.name} a été choisi dans la démonstration.`); }}>Choisir {offer.name.split(" ")[0]}</Button><Button variant="outline" className="full-width" onClick={() => navigate("clientChat")}>Poser une question</Button></div>
    </>;
  }

  if (screen === "clientMission") {
    return <>
      <PageHeading title="Mission attribuée" onBack={() => navigate("clientHome")} />
      <Card className="mission-summary"><div className="card-title-row"><strong>Provisions du mois · Lomé</strong><StatusPill>Attribuée</StatusPill></div><div className="summary-row"><span>Intervenant</span><strong>Koffi A.</strong></div><div className="summary-row"><span>Budget plafond</span><strong>45 000 FCFA</strong></div><div className="summary-row"><span>Prix</span><strong>{(Number(offers[selectedOffer].price.replace(" ", ""))).toLocaleString("fr-FR")} FCFA</strong></div></Card>
      <div className="action-stack"><Button variant="accent" className="full-width" onClick={() => navigate("payment")}>{paymentInitiated ? "Voir le paiement" : "Payer en séquestre"}</Button><Button className="full-width" onClick={() => navigate("clientTracking")}>Suivre la mission</Button><div className="button-pair"><Button variant="outline" onClick={() => navigate("clientChat")}>Chat</Button><Button variant="outline" onClick={() => navigate("clientCall")}>Appel</Button></div></div>
    </>;
  }

  if (screen === "clientChat") return <MessageThread isProvider={false} notify={notify} navigate={navigate} />;
  if (screen === "clientCall") return <CallScreen name="Koffi A." initial="K" onHangup={() => navigate("clientMission")} onMessages={() => navigate("clientChat")} />;

  if (screen === "payment") {
    const steps = [
      { title: "Initié", detail: "Vous avez lancé le paiement", complete: paymentInitiated },
      { title: "Attente fonds", detail: "Confirmation du prestataire simulé", complete: paymentInitiated },
      { title: "Séquestré", detail: "Fonds bloqués, la mission démarre", complete: paymentInitiated },
      { title: "Versement envoyé", detail: "Après les confirmations", complete: paymentClosed },
      { title: "Clôturé", detail: "Reçu généré", complete: paymentClosed },
    ];
    return <>
      <PageHeading title="Paiement" onBack={() => navigate("clientMission")} />
      <Card className="payment-total"><span>Montant à payer</span><Total>49 500 FCFA</Total><small>Paiement simulé · aucun argent réel</small></Card>
      <h2 className="section-label">ÉTAT DES FONDS</h2>
      <ol className="payment-steps">{steps.map((step) => <li className={step.complete ? "step-complete" : ""} key={step.title}><span className="step-marker" /><div><strong>{step.title}</strong><p>{step.detail}</p></div></li>)}</ol>
      {!paymentInitiated && <Button className="full-width" onClick={startPayment}>Simuler le paiement</Button>}
      {paymentInitiated && <Button className="full-width" onClick={() => navigate("clientTracking")}>Suivre la mission</Button>}
      <p className="footnote centered">Cette maquette ne déclenche aucun paiement réel.</p>
    </>;
  }

  if (screen === "clientTracking") {
    const stages = [
      ["Publiée", "30 nov., 09:10", true],
      ["Attribuée", "30 nov., 11:02", true],
      ["En cours", "1 déc., 08:05", true],
      ["Preuve déposée", "1 déc., 14:12", true],
      ["En route", "Koffi se dirige vers Bè-Kpota", true],
      ["Livrée", "", clientDelivered],
      ["Confirmée", "", paymentClosed],
    ] as const;
    return <>
      <PageHeading title="Suivi de la mission" onBack={() => navigate("clientMission")} />
      <ol className="tracking-timeline">{stages.map(([title, detail, complete], index) => <li className={complete ? "timeline-complete" : ""} key={title}><span className="timeline-dot" /><div><strong>{title}</strong>{detail && <small>{detail}</small>}{index === 4 && <StatusPill tone="amber">En route</StatusPill>}</div></li>)}</ol>
      <div className="action-stack"><Button variant="outline" className="full-width" onClick={() => navigate("proofs")}>Voir les preuves</Button><Button className="full-width" onClick={() => navigate("clientDeliveryCode")}>Saisir le code de remise</Button></div>
    </>;
  }

  if (screen === "proofs") {
    return <>
      <PageHeading title="Preuves" onBack={() => navigate("clientTracking")} />
      <h2 className="section-label">PHOTOS DATÉES</h2>
      <div className="proof-grid"><ImagePlaceholder>Marché · 1 déc., 14:12</ImagePlaceholder><ImagePlaceholder>Articles · 1 déc., 14:20</ImagePlaceholder></div>
      <Card className="receipt-proof"><strong>Reçu d’achat</strong><ImagePlaceholder>Reçu · 41 200 FCFA</ImagePlaceholder><small>Total conforme au plafond de 45 000 FCFA</small></Card>
      <Button className="full-width" onClick={() => navigate("clientDeliveryCode")}>Confirmer la réception</Button>
    </>;
  }

  if (screen === "clientDeliveryCode") {
    return <>
      <PageHeading title="Code de remise" onBack={() => navigate("clientTracking")} />
      <Card className="instruction-card"><p>Koffi est arrivé. Demandez le code à votre proche sur place et saisissez-le pour valider la livraison.</p></Card>
      <form className="stack-form" onSubmit={submitDeliveryCode}>
        <DigitCodeInput id="delivery-code-client" label="Code à 6 chiffres" value={deliveryCode} onChange={setDeliveryCode} hint={codeAttempts > 0 ? `${3 - codeAttempts} essai(s) restant(s).` : "Le code est à usage unique. Trois essais maximum."} />
        {alertedInvalidCode && <StatusPill tone="red">Code incorrect · tentative signalée</StatusPill>}
        <Button type="submit" className="full-width" disabled={codeAttempts >= 3}>Valider la remise</Button>
      </form>
    </>;
  }

  if (screen === "receipt") {
    return <>
      <PageHeading title="Reçu de paiement" onBack={() => navigate("clientHome")} />
      <Card className="receipt-card"><div className="card-title-row"><strong>Reçu n° RD-2026-0142</strong><StatusPill tone={paymentClosed ? "green" : "amber"}>{paymentClosed ? "Clôturé" : clientDelivered ? "En attente de confirmation" : "Paiement simulé"}</StatusPill></div><div className="summary-row"><span>Mission</span><strong>Provisions du mois</strong></div><div className="summary-row"><span>Intervenant</span><strong>Koffi A.</strong></div><div className="summary-row"><span>Provisions</span><strong>41 200 FCFA</strong></div><div className="summary-row"><span>Service</span><strong>4 500 FCFA</strong></div><div className="summary-row"><span>Date</span><strong>2 déc. 2026</strong></div></Card>
      <Card className="receipt-total"><span>Total payé</span><strong>45 700 FCFA</strong></Card>
      {!paymentClosed && <p className="notice-text">Le paiement reste en séquestre jusqu’à la confirmation des deux parties.</p>}
      <Button className="full-width" onClick={() => navigate("clientHome")}>Retour à l’accueil</Button>
    </>;
  }

  return null;
}
