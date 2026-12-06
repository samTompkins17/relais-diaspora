export type RequestType = "course" | "service" | "maison" | "construction";
export type RequestStatus = "publiee" | "attribuee" | "terminee" | "annulee";

export interface RequestItem {
  label: string;
  quantity: number;
}

interface BaseCreateRequest {
  title: string;
  description: string;
}

export type CreateRequest =
  | (BaseCreateRequest & {
      type: "course";
      location: string;
      deadline: string;
      budget_max: number;
      items: RequestItem[];
    })
  | (BaseCreateRequest & {
      type: "service";
      category: string;
      appointment_at: string;
      location?: string;
      budget_max?: number;
    })
  | (BaseCreateRequest & {
      type: "maison";
      start_date: string;
      end_date: string;
      address: string;
      budget_max?: number;
    })
  | (BaseCreateRequest & {
      type: "construction";
      location?: string;
      quote_amount: number;
      milestones: Array<{ label: string; amount: number }>;
    });

export interface Request {
  id: number;
  client_id: number;
  type: RequestType;
  title: string;
  description: string;
  status: RequestStatus;
  selected_offer_id: number | null;
  location?: string | null;
  deadline?: string | null;
  budget_max?: number | null;
  category?: string | null;
  appointment_at?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  address?: string | null;
  quote_amount?: number | null;
  items?: RequestItem[];
  created_at: string;
}

export interface Offer {
  id: number;
  request_id: number;
  intervenant_id: number;
  intervenant_pseudonym: string;
  price: number;
  estimated_delay_hours: number;
  status: "proposee" | "retenue" | "cloturee";
  created_at: string;
}

export interface CreateOffer {
  price: number;
  estimated_delay_hours: number;
}
