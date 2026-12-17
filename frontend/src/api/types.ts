// Contrats partagés entre les pages et l'API ; garder ces types alignés sur openapi.yaml.
export type UserRole = 'client' | 'intervenant' | 'responsable' | 'administrateur';
export type UserStatus = 'actif' | 'en_attente' | 'rejete' | 'restreint' | 'suspendu';
export type SpecialtyType = 'livreur' | 'prestataire' | 'gardien';
export type RequestType = 'course' | 'service' | 'maison' | 'construction';
export type RequestStatus = 'publiee' | 'attribuee' | 'terminee' | 'annulee';
export type MissionStatus = 'attribuee' | 'en_cours' | 'preuve_deposee' | 'en_route' | 'livree' | 'confirmee' | 'annulee';
export type PaymentStatus =
  | 'initie' | 'attente_fonds' | 'echec' | 'sequestre' | 'versement_envoye'
  | 'attente_confirmation' | 'cloture' | 'litige' | 'rembourse';

export interface User { id: number; pseudonym: string; role: UserRole; status: UserStatus; consent_at?: string | null; email?: string; phone?: string }
export interface AuthResponse { user: User; token: string; token_type: string }
export interface OtpChallenge { challenge_id: string; expires_at: string; otp_code?: string }
export interface IntervenantProfile {
  user_id: number; pseudonym?: string; specialty_type: SpecialtyType; document_file_id: number | null;
  status: 'en_attente' | 'valide' | 'rejete'; rejection_reason: string | null; validated_by?: number | null; validated_at?: string | null;
}
export interface FileObject { id: number; type: 'piece_identite' | 'preuve_etape' | 'recu_achat'; mime: string; size: number; created_at: string }
export interface RequestItem { label: string; quantity: number }
export interface Milestone {
  id: number; request_id: number; label: string; amount: number; position: number;
  status: 'a_payer' | 'sequestre' | 'valide'; payment_id?: number | null; validated_at?: string | null;
}
export interface RequestDto {
  id: number; client_id: number; type: RequestType; title: string; description: string; status: RequestStatus;
  selected_offer_id?: number | null; location?: string | null; deadline?: string | null; budget_max?: number | null;
  category?: string | null; appointment_at?: string | null; start_date?: string | null; end_date?: string | null;
  address?: string | null; quote_amount?: number | null; items?: RequestItem[]; created_at: string; milestones?: Milestone[];
}
export type CreateRequestBody =
  | { type: 'course'; title: string; description: string; location: string; deadline: string; budget_max: number; items: RequestItem[] }
  | { type: 'service'; title: string; description: string; category: string; appointment_at: string; location?: string; budget_max?: number }
  | { type: 'maison'; title: string; description: string; start_date: string; end_date: string; address: string; budget_max?: number }
  | { type: 'construction'; title: string; description: string; location?: string; quote_amount: number; milestones: { label: string; amount: number }[] };
export interface Offer {
  id: number; request_id: number; intervenant_id: number; intervenant_pseudonym?: string; price: number;
  estimated_delay_hours: number; status: 'proposee' | 'retenue' | 'cloturee'; created_at: string;
}
export interface Mission { id: number; request_id: number; offer_id: number; status: MissionStatus; code_used_at?: string | null; closed_at?: string | null }
export interface MissionStep { id: number; mission_id: number; step: 'en_cours' | 'preuve_deposee' | 'en_route' | 'livree'; note?: string | null; file_id?: number | null; created_by: number; created_at: string }
export interface PaymentOtpChallenge { expires_at: string; otp_code?: string }
export interface Payment {
  id: number; mission_id: number; milestone_id?: number | null; amount: number; currency: 'XOF'; status: PaymentStatus;
  provider_reference?: string | null; confirmed_client_at?: string | null; confirmed_intervenant_at?: string | null; confirmation_deadline_at?: string | null;
}
export interface MissionDetail extends Mission { steps: MissionStep[]; payment: Payment | null; counterpart: { id: number; pseudonym: string } }
export interface AcceptOfferResponse { mission: Mission; delivery_code: string }
export interface Message { id: number; mission_id: number; content: string; masked: boolean; sender: { id: number; pseudonym: string }; created_at: string }
export interface CallToken { token: string; expires_at: string; identity: string }
export interface Review { id: number; mission_id: number; author_id: number; author_pseudonym: string; intervenant_id: number; rating: number; comment?: string | null; created_at: string }
export interface LedgerEntry { id: number; payment_id: number; type: 'sequestre' | 'sortie_intervenant' | 'remboursement'; amount: number; reference: string; created_at: string }
export interface PaymentReceipt { payment: Payment; ledger_entries: LedgerEntry[]; issued_at: string; reference: string }
export interface Dispute { id: number; payment_id: number; opened_by: number; reason: string; status: 'ouvert' | 'tranche'; decided_by?: number | null; decision?: 'versement' | 'remboursement' | null; decided_at?: string | null }
export interface DisputeDetail extends Dispute {
  payment: Payment;
  mission_steps: MissionStep[];
  files: FileObject[];
  messages: Message[];
  mission?: { id: number; statut: string; request_id: number; offer_id: number } | null;
  request?: { id: number; titre: string; type: string; client_id: number; lieu?: string | null } | null;
}
export interface Alert {
  id: number; type: string; detection_log_id: number; status: 'ouverte' | 'traitee'; handled_by?: number | null;
  decision?: 'ignorer' | 'avertir' | 'restreindre' | null; handled_at?: string | null;
  detection?: {
    user_id: number; pseudonym: string; source: 'chat' | 'description' | 'profil' | 'code';
    rules: string[]; score: number; decision: 'autorise' | 'masque'; created_at: string;
    message_id?: number | null; message_content?: string | null;
  } | null;
  // Champs du serveur mock, conservés pour compatibilité pendant la transition.
  source?: string; score?: number;
}
export interface Setting { key: string; value: string }
export interface AuditLog {
  id: number; admin_id: number; action: string; target?: string | null;
  before?: unknown; after?: unknown; created_at: string;
}
export interface Page<T> { data: T[]; meta?: { current_page: number; last_page: number; per_page: number; total: number } }
