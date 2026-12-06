import { useEffect, useState } from "react";
import type { AppScreen, Role } from "./app-model";
import { homeScreen } from "./app-model";
import { AppFrame } from "./components/ui";
import { CommonScreens } from "./pages/CommonScreens";
import { AdminScreens } from "./pages/AdminScreens";
import { AuthScreen } from "./pages/AuthScreen";
import { ClientScreens } from "./pages/ClientScreens";
import { ModeratorScreens } from "./pages/ModeratorScreens";
import { ProviderScreens } from "./pages/ProviderScreens";
import "./App.css";

const screensWithNavigation: Record<Role, AppScreen[]> = {
  client: [
    "clientHome", "clientRequests", "clientMessages", "clientProfile",
    "offersList", "clientMission", "receipt", "notifications", "privacy", "offline",
  ],
  provider: [
    "providerHome", "availableRequests", "providerMessages", "providerProfile",
    "requestDetail", "providerOffers", "providerMission", "providerHistory",
    "notifications", "privacy", "offline",
  ],
  moderator: [
    "moderatorHome", "providers", "alerts", "disputes",
  ],
  admin: [
    "adminHome", "adminUsers", "adminRoles", "adminSettings",
  ],
};

function App() {
  const [role, setRole] = useState<Role>("client");
  const [screen, setScreen] = useState<AppScreen>("auth");
  const [toast, setToast] = useState("");
  const [paymentInitiated, setPaymentInitiated] = useState(false);
  const [clientDelivered, setClientDelivered] = useState(false);
  const [providerConfirmed, setProviderConfirmed] = useState(false);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(""), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const notify = (message: string) => setToast(message);
  const navigate = (nextScreen: AppScreen) => setScreen(nextScreen);
  const paymentClosed = paymentInitiated && clientDelivered && providerConfirmed;

  function confirmProviderPayout() {
    if (!paymentInitiated || !clientDelivered) {
      notify("Le paiement reste séquestré jusqu’à la confirmation de la remise par le client.");
      return;
    }
    if (providerConfirmed) {
      notify("La confirmation de versement a déjà été enregistrée.");
      return;
    }
    setProviderConfirmed(true);
    notify("Confirmation enregistrée dans la démonstration.");
  }

  function renderScreens() {
    if (role === "client") {
      return <ClientScreens
        screen={screen}
        navigate={navigate}
        notify={notify}
        paymentInitiated={paymentInitiated}
        clientDelivered={clientDelivered}
        paymentClosed={paymentClosed}
        startPayment={() => {
          setPaymentInitiated(true);
          notify("Paiement simulé : aucun argent réel n’a été transféré.");
        }}
        confirmDelivery={() => {
          if (!paymentInitiated) {
            notify("Le paiement doit être placé en séquestre avant la confirmation.");
            return;
          }
          setClientDelivered(true);
          notify("Remise confirmée. Le versement attend la confirmation de l’intervenant.");
        }}
      />;
    }
    if (role === "provider") {
      return <ProviderScreens
        screen={screen}
        navigate={navigate}
        notify={notify}
        clientDelivered={clientDelivered}
        paymentClosed={paymentClosed}
        confirmProviderPayout={confirmProviderPayout}
      />;
    }
    if (role === "moderator") {
      return <ModeratorScreens screen={screen} navigate={navigate} notify={notify} />;
    }
    return <AdminScreens screen={screen} navigate={navigate} notify={notify} />;
  }

  if (screen === "auth") {
    return <div className="app-shell"><AuthScreen
      role={role}
      onRoleChange={setRole}
      onLogin={() => {
        setScreen(homeScreen[role]);
        notify("Connexion de démonstration uniquement.");
      }}
    />{toast && <div className="toast-message" role="status">{toast}</div>}</div>;
  }

  return <div className={`app-shell role-${role}`}>
    <AppFrame role={role} screen={screen} navigate={navigate} showNavigation={screensWithNavigation[role].includes(screen)}>
      <>
        <CommonScreens screen={screen} role={role} navigate={navigate} notify={notify} />
        {renderScreens()}
      </>
    </AppFrame>
    <button className="demo-role-switch" type="button" onClick={() => setScreen("auth")}>Changer d’espace de démonstration</button>
    {toast && <div className="toast-message" role="status">{toast}</div>}
  </div>;
}

export default App;
