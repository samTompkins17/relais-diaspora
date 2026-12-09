import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth, homePath } from '@/lib/auth';
import type { UserRole } from '@/api/types';
import { Loading } from '@/ui';
import { LoginPage, OtpPage, RegisterPage } from '@/pages/auth';
import { HomePage, OfferProfilePage, OffersPage, RecapPage, RequestFormPage, RequestsPage } from '@/pages/client';
import { DeliveryCodePage, MissionPage, OpenDisputePage, PaymentFailedPage, PaymentPage, ReceiptPage, ReceptionPage, ReviewPage } from '@/pages/mission';
import { CallPage, ChatPage, ChatPrivacyPage, MessagesPage } from '@/pages/chat';
import { InfoPage, NotificationsPage, OfflinePage, ProfilePage } from '@/pages/misc';
import { AccountStatusPage, BecomeIntervenantPage, DeliverCodePage, IntervenantMissionPage, IntervenantRequestsPage, MakeOfferPage, MyOffersPage } from '@/pages/intervenant';
import { AdminHomePage, AdminRolePage, AdminSettingsPage, AdminUsersPage, AlertDetailPage, AlertsPage, DisputeDetailPage, DisputesPage, ModIntervenantsPage, ModValidationPage, StaffHomePage } from '@/pages/staff';

function Guard({ roles, children }: { roles?: UserRole[]; children: ReactNode }) {
  const { user, loading } = useAuth(); const loc = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/connexion" replace state={{ from: loc.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homePath(user)} replace />;
  // Un intervenant non validé n'accède qu'à son espace de validation
  if (user.role === 'intervenant' && user.status !== 'actif' && !/^\/(i\/(compte|inscription)|profil|notifications|hors-connexion)/.test(loc.pathname)) return <Navigate to="/i/compte" replace />;
  return <>{children}</>;
}
const C: UserRole[] = ['client']; const I: UserRole[] = ['intervenant']; const CI: UserRole[] = ['client', 'intervenant']; const R: UserRole[] = ['responsable', 'administrateur']; const A: UserRole[] = ['administrateur'];
const g = (roles: UserRole[] | undefined, el: ReactNode) => <Guard roles={roles}>{el}</Guard>;

export default function App() {
  const { user, loading } = useAuth();
  return (
    <Routes>
      <Route path="/" element={loading ? <Loading /> : <Navigate to={user ? homePath(user) : '/connexion'} replace />} />
      <Route path="/connexion" element={<LoginPage />} />
      <Route path="/inscription" element={<RegisterPage />} />
      <Route path="/otp" element={<OtpPage />} />
      <Route path="/hors-connexion" element={<OfflinePage />} />

      <Route path="/accueil" element={g(C, <HomePage />)} />
      <Route path="/demandes" element={g(C, <RequestsPage />)} />
      <Route path="/demandes/nouvelle/:type" element={g(C, <RequestFormPage />)} />
      <Route path="/demandes/recapitulatif" element={g(C, <RecapPage />)} />
      <Route path="/demandes/:id/offres" element={g(C, <OffersPage />)} />
      <Route path="/demandes/:id/offres/:offerId" element={g(C, <OfferProfilePage />)} />
      <Route path="/missions/:id" element={g(C, <MissionPage />)} />
      <Route path="/missions/:id/code" element={g(C, <DeliveryCodePage />)} />
      <Route path="/missions/:id/paiement" element={g(C, <PaymentPage />)} />
      <Route path="/missions/:id/paiement/echec" element={g(C, <PaymentFailedPage />)} />
      <Route path="/missions/:id/reception" element={g(C, <ReceptionPage />)} />
      <Route path="/missions/:id/litige" element={g(C, <OpenDisputePage />)} />
      <Route path="/missions/:id/recu" element={g(C, <ReceiptPage />)} />
      <Route path="/missions/:id/avis" element={g(C, <ReviewPage />)} />

      <Route path="/messages" element={g(CI, <MessagesPage />)} />
      <Route path="/messages/confidentialite" element={g(CI, <ChatPrivacyPage />)} />
      <Route path="/missions/:id/chat" element={g(CI, <ChatPage />)} />
      <Route path="/missions/:id/confidentialite" element={g(CI, <ChatPrivacyPage />)} />
      <Route path="/missions/:id/appel" element={g(CI, <CallPage />)} />

      <Route path="/i/inscription" element={g(I, <BecomeIntervenantPage />)} />
      <Route path="/i/compte" element={g(I, <AccountStatusPage />)} />
      <Route path="/i/demandes" element={g(I, <IntervenantRequestsPage />)} />
      <Route path="/i/demandes/:id" element={g(I, <MakeOfferPage />)} />
      <Route path="/i/offres" element={g(I, <MyOffersPage />)} />
      <Route path="/i/missions/:id" element={g(I, <IntervenantMissionPage />)} />
      <Route path="/i/missions/:id/code" element={g(I, <DeliverCodePage />)} />
      <Route path="/i/missions/:id/litige" element={g(I, <OpenDisputePage who="intervenant" />)} />

      <Route path="/r/accueil" element={g(R, <StaffHomePage />)} />
      <Route path="/r/intervenants" element={g(R, <ModIntervenantsPage />)} />
      <Route path="/r/intervenants/:id" element={g(R, <ModValidationPage />)} />
      <Route path="/r/alertes" element={g(R, <AlertsPage />)} />
      <Route path="/r/alertes/:id" element={g(R, <AlertDetailPage />)} />
      <Route path="/r/litiges" element={g(R, <DisputesPage />)} />
      <Route path="/r/litiges/:id" element={g(R, <DisputeDetailPage />)} />

      <Route path="/a/accueil" element={g(A, <AdminHomePage />)} />
      <Route path="/a/utilisateurs" element={g(A, <AdminUsersPage />)} />
      <Route path="/a/utilisateurs/:id" element={g(A, <AdminRolePage />)} />
      <Route path="/a/parametres" element={g(A, <AdminSettingsPage />)} />

      <Route path="/profil" element={g(undefined, <ProfilePage />)} />
      <Route path="/profil/:section" element={g(undefined, <InfoPage />)} />
      <Route path="/notifications" element={g(undefined, <NotificationsPage />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
