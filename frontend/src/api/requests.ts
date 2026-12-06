import { apiClient } from "./client";
import type { CreateOffer, CreateRequest, Offer, Request } from "./types";

interface Paginated<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
}

export async function listRequests(params?: {
  type?: Request["type"];
  status?: Request["status"];
  page?: number;
}): Promise<Paginated<Request>> {
  const { data } = await apiClient.get<Paginated<Request>>("/requests", { params });
  return data;
}

export async function createRequest(payload: CreateRequest): Promise<Request> {
  const { data } = await apiClient.post<Request>("/requests", payload);
  return data;
}

export async function listOffers(requestId: number): Promise<Offer[]> {
  const { data } = await apiClient.get<{ data: Offer[] }>(
    `/requests/${requestId}/offers`,
  );
  return data.data;
}

export async function createOffer(
  requestId: number,
  payload: CreateOffer,
): Promise<Offer> {
  const { data } = await apiClient.post<Offer>(
    `/requests/${requestId}/offers`,
    payload,
  );
  return data;
}
