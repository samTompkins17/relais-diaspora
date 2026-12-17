import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { lazy, Suspense, type ReactNode } from 'react';
import { useAuth, homePath } from '@/lib/auth';
import type { UserRole } from '@/api/types';
import { Loading } from '@/ui';

// Les pages sont chargées à la demande ; Guard centralise les contrôles d'accès par rôle.
const LoginPage = lazy(() => import('@/pages/auth').then((m) => ({ default: m.LoginPage })));
const OtpPage = lazy(() => import('@/pages/auth').then((m) => ({ default: m.OtpPage })));
const RegisterPage = lazy(() => import('@/pages/auth').then((m) => ({ default: m.RegisterPage })));
const HomePage = lazy(() => import('@/pages/client').then((m) => ({ default: m.HomePage })));
const OfferProfilePage = lazy(() => import('@/pages/client').then((m) => ({ default: m.OfferProfilePage })));
const OffersPage = lazy(() => import('@/pages/client').then((m) => ({ default: m.OffersPage })));
const RecapPage = lazy(() => import('@/pages/client').then((m) => ({ default: m.RecapPage })));
const RequestFormPage = lazy(() => import('@/pages/client').then((m) => ({ default: m.RequestFormPage })));
const RequestsPage = lazy(() => import('@/pages/client').then((m) => ({ default: m.RequestsPage })));
const DeliveryCodePage = lazy(() => import('@/pages/mission').then((m) => ({ default: m.DeliveryCodePage })));
const MissionPage = lazy(() => import('@/pages/mission').then((m) => ({ default: m.MissionPage })));
const OpenDisputePage = lazy(() => import('@/pages/mission').then((m) => ({ default: m.OpenDisputePage })));
const PaymentFailedPage = lazy(() => import('@/pages/mission').then((m) => ({ default: m.PaymentFailedPage })));
const PaymentPage = lazy(() => import('@/pages/mission').then((m) => ({ default: m.PaymentPage })));
const ReceiptPage = lazy(() => import('@/pages/mission').then((m) => ({ default: m.ReceiptPage })));
const ReceptionPage = lazy(() => import('@/pages/mission').then((m) => ({ default: m.ReceptionPage })));
const ReviewPage = lazy(() => import('@/pages/mission').then((m) => ({ default: m.ReviewPage })));
const CallPage = lazy(() => import('@/pages/call').then((m) => ({ default: m.CallPage })));
const ChatPage = lazy(() => import('@/pages/chat').then((m) => ({ default: m.ChatPage })));
const ChatPrivacyPage = lazy(() => import('@/pages/chat').then((m) => ({ default: m.ChatPrivacyPage })));
const MessagesPage = lazy(() => import('@/pages/chat').then((m) => ({ default: m.MessagesPage })));
const InfoPage = lazy(() => import('@/pages/misc').then((m) => ({ default: m.InfoPage })));
const NotificationsPage = lazy(() => import('@/pages/misc').then((m) => ({ default: m.NotificationsPage })));
const OfflinePage = lazy(() => import('@/pages/misc').then((m) => ({ default: m.OfflinePage })));
const ProfilePage = lazy(() => import('@/pages/misc').then((m) => ({ default: m.ProfilePage })));
const AccountStatusPage = lazy(() => import('@/pages/intervenant').then((m) => ({ default: m.AccountStatusPage })));
const BecomeIntervenantPage = lazy(() => import('@/pages/intervenant').then((m) => ({ default: m.BecomeIntervenantPage })));
const DeliverCodePage = lazy(() => import('@/pages/intervenant').then((m) => ({ default: m.DeliverCodePage })));
const IntervenantMissionPage = lazy(() => import('@/pages/intervenant').then((m) => ({ default: m.IntervenantMissionPage })));
const IntervenantRequestsPage = lazy(() => import('@/pages/intervenant').then((m) => ({ default: m.IntervenantRequestsPage })));
const IntervenantReviewsPage = lazy(() => import('@/pages/intervenant').then((m) => ({ default: m.IntervenantReviewsPage })));
const MakeOfferPage = lazy(() => import('@/pages/intervenant').then((m) => ({ default: m.MakeOfferPage })));
const MyOffersPage = lazy(() => import('@/pages/intervenant').then((m) => ({ default: m.MyOffersPage })));
const AdminAuditLogsPage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.AdminAuditLogsPage })));
const AdminHomePage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.AdminHomePage })));
const AdminRolePage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.AdminRolePage })));
const AdminSettingsPage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.AdminSettingsPage })));
const AdminUsersPage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.AdminUsersPage })));
const AlertDetailPage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.AlertDetailPage })));
const AlertsPage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.AlertsPage })));
const DisputeDetailPage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.DisputeDetailPage })));
const DisputesPage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.DisputesPage })));
const ModIntervenantsPage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.ModIntervenantsPage })));
const ModMissionsPage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.ModMissionsPage })));
const ModValidationPage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.ModValidationPage })));
const StaffHomePage = lazy(() => import('@/pages/staff').then((m) => ({ default: m.StaffHomePage })));

function Guard({ roles, children }: { roles?: UserRole[]; children: ReactNode }) {
  const { user, loading } = useAuth(); const loc = useLocation();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/connexion" replace state={{ from: loc.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homePath(user)} replace />;
  // Un intervenant non validé n'accède qu'à son espace de validation
  if (user.role === 'intervenant' && user.status !== 'actif' && !/^\/(i\/(compte|inscription)|profil|notifications|hors-connexion)/.test(loc.pathname)) return <Navigate to="/i/compte" replace />;
  return <>{children}</>;
}
const C: UserRole[] = ['client']; const I: UserRole[] = ['intervenant']; const CI: UserRole[] = ['client', 'intervenant']; const R: UserRole[] = ['responsable']; const A: UserRole[] = ['administrateur'];
const g = (roles: UserRole[] | undefined, el: ReactNode) => <Guard roles={roles}>{el}</Guard>;

export default function App() {
  const { user, loading } = useAuth();
  return (
    <Suspense fallback={<Loading />}>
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
      <Route path="/i/avis" element={g(I, <IntervenantReviewsPage />)} />
      <Route path="/i/missions/:id" element={g(I, <IntervenantMissionPage />)} />
      <Route path="/i/missions/:id/code" element={g(I, <DeliverCodePage />)} />
      <Route path="/i/missions/:id/litige" element={g(I, <OpenDisputePage who="intervenant" />)} />

      <Route path="/r/accueil" element={g(R, <StaffHomePage />)} />
      <Route path="/r/intervenants" element={g(R, <ModIntervenantsPage />)} />
      <Route path="/r/intervenants/:id" element={g(R, <ModValidationPage />)} />
      <Route path="/r/missions" element={g(R, <ModMissionsPage />)} />
      <Route path="/r/alertes" element={g(R, <AlertsPage />)} />
      <Route path="/r/alertes/:id" element={g(R, <AlertDetailPage />)} />
      <Route path="/r/litiges" element={g(R, <DisputesPage />)} />
      <Route path="/r/litiges/:id" element={g(R, <DisputeDetailPage />)} />

      <Route path="/a/accueil" element={g(A, <AdminHomePage />)} />
      <Route path="/a/journal" element={g(A, <AdminAuditLogsPage />)} />
      <Route path="/a/utilisateurs" element={g(A, <AdminUsersPage />)} />
      <Route path="/a/utilisateurs/:id" element={g(A, <AdminRolePage />)} />
      <Route path="/a/parametres" element={g(A, <AdminSettingsPage />)} />

      <Route path="/profil" element={g(undefined, <ProfilePage />)} />
      <Route path="/profil/:section" element={g(undefined, <InfoPage />)} />
      <Route path="/notifications" element={g(undefined, <NotificationsPage />)} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </Suspense>
  );
}
