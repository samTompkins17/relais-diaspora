import type { MissionStatus, PaymentStatus, RequestStatus, RequestType, SpecialtyType, UserRole } from '@/api/types';

// Formatages et libellés communs pour éviter des affichages différents d'un écran à l'autre.
const nf = new Intl.NumberFormat('fr-FR');
/** 12500 -> « 12 500 » (espace insécable, entiers FCFA) */
export const num = (n: number) => nf.format(Math.round(n)).replace(/[\u202f\u00a0]/g, '\u00a0');
export const fcfa = (n: number) => `${num(n)}\u00a0FCFA`;
export const parseAmount = (s: string) => parseInt(s.replace(/\D/g, ''), 10) || 0;

export const timeAgo = (iso: string) => {
  const d = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(d / 60000), h = Math.floor(m / 60), j = Math.floor(h / 24);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  if (h < 24) return `il y a ${h} h`;
  return `il y a ${j} j`;
};
export const hhmm = (iso: string) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
export const dayShort = (iso: string) => {
  const d = new Date(iso); const t = new Date();
  if (d.toDateString() === t.toDateString()) return hhmm(iso);
  const y = new Date(t.getTime() - 864e5);
  return d.toDateString() === y.toDateString() ? 'Hier' : d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
};
export const hoursLeft = (iso?: string | null) => (iso ? Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 36e5)) : null);

export const typeLabel: Record<RequestType, string> = { course: 'Course', service: 'Service', maison: 'Maison', construction: 'Construction' };
export const specialtyLabel: Record<SpecialtyType, string> = { livreur: 'Livreur', prestataire: 'Prestataire', gardien: 'Gardien' };
export const roleLabel: Record<UserRole, string> = { client: 'Client', intervenant: 'Intervenant', responsable: 'Responsable', administrateur: 'Administrateur' };
export const requestStatusLabel: Record<RequestStatus, string> = { publiee: 'Publiée', attribuee: 'En cours', terminee: 'Terminée', annulee: 'Annulée' };
export const missionStatusLabel: Record<MissionStatus, string> = { attribuee: 'Attribuée', en_cours: 'En cours', preuve_deposee: 'Preuve déposée', en_route: 'En route', livree: 'Livrée', confirmee: 'Confirmée', annulee: 'Annulée' };
export const isSettled = (s?: PaymentStatus) => s === 'cloture' || s === 'rembourse';
export const FUNDED: PaymentStatus[] = ['sequestre', 'versement_envoye', 'attente_confirmation', 'cloture', 'litige'];

/** Valide l'e-mail côté client (le serveur reste l'autorité). */
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
/** Heure de format « 00:42 ». */
export const mmss = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
export const initial = (s?: string) => (s?.trim()[0] ?? '?').toUpperCase();
export const pad6 = (digits: string[]) => Array.from({ length: 6 }, (_, i) => digits[i] ?? '');
