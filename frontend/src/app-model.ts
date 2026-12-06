export type Role = "client" | "provider" | "moderator" | "admin";

export type AppScreen =
  | "auth"
  | "clientHome"
  | "clientRequests"
  | "clientMessages"
  | "clientProfile"
  | "requestTypes"
  | "courseForm"
  | "requestReview"
  | "offersList"
  | "offerDetail"
  | "clientMission"
  | "clientChat"
  | "clientCall"
  | "payment"
  | "clientTracking"
  | "proofs"
  | "clientDeliveryCode"
  | "receipt"
  | "providerVerification"
  | "providerStatus"
  | "providerHome"
  | "providerMessages"
  | "providerProfile"
  | "availableRequests"
  | "requestDetail"
  | "offerForm"
  | "providerOffers"
  | "providerMission"
  | "providerChat"
  | "providerCall"
  | "providerTracking"
  | "evidence"
  | "providerDeliveryCode"
  | "providerPayment"
  | "providerHistory"
  | "moderatorHome"
  | "providers"
  | "providerDetail"
  | "alerts"
  | "alertDetail"
  | "disputes"
  | "disputeDetail"
  | "adminHome"
  | "adminUsers"
  | "adminRoles"
  | "adminSettings"
  | "initialData"
  | "notifications"
  | "privacy"
  | "offline";

export type Navigate = (screen: AppScreen) => void;
export type Notify = (message: string) => void;

export const homeScreen: Record<Role, AppScreen> = {
  client: "clientHome",
  provider: "providerHome",
  moderator: "moderatorHome",
  admin: "adminHome",
};

export const roleSubtitles: Record<Role, string> = {
  client: "Commandez, suivez et payez vos courses au pays.",
  provider: "Trouvez des missions et soyez payé sans contestation.",
  moderator: "Espace responsable · back-office",
  admin: "Espace administrateur · accès sécurisé",
};
