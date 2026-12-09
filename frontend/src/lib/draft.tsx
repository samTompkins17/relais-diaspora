import { createContext, useContext, useState, type ReactNode } from 'react';
import type { CreateRequestBody, RequestType } from '@/api/types';

/** Brouillon de demande partagé entre le formulaire et le récapitulatif. */
export interface Draft { type: RequestType; body: Partial<CreateRequestBody> & Record<string, unknown>; summary: { label: string; value: string }[]; items?: { label: string; quantity: number }[]; headline: string; sub: string }
const Ctx = createContext<{ draft: Draft | null; setDraft: (d: Draft | null) => void }>({ draft: null, setDraft: () => {} });
export const useDraft = () => useContext(Ctx);
export function DraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  return <Ctx.Provider value={{ draft, setDraft }}>{children}</Ctx.Provider>;
}
