import { afterEach, describe, expect, it, vi } from 'vitest';
import { api, ApiError, normalizeUser, tokenStore } from '../src/api/client';
import { mockRequest } from '../src/api/mock';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('API response normalization', () => {
  it('normalizes the Laravel user field names', () => {
    expect(normalizeUser({
      id: 8,
      role: 'intervenant',
      pseudonyme: 'Mawuli',
      statut: 'en_attente',
      consentement_at: null,
      email: 'mawuli@example.test',
      telephone: '+22890000000',
    })).toEqual({
      id: 8,
      role: 'intervenant',
      pseudonym: 'Mawuli',
      status: 'en_attente',
      consent_at: null,
      email: 'mawuli@example.test',
      phone: '+22890000000',
    });
  });

  it('unwraps a Laravel JSON resource envelope', () => {
    expect(normalizeUser({
      data: { id: 7, role: 'administrateur', pseudonyme: 'Admin', statut: 'actif' },
    })).toMatchObject({ id: 7, pseudonym: 'Admin', status: 'actif' });
  });

  it('rejects malformed user payloads explicitly', () => {
    expect(() => normalizeUser({ id: 1, role: 'client' })).toThrow(ApiError);
  });

  it('clears an expired session after a 401 from a protected API route', async () => {
    const values = new Map<string, string>();
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => { values.set(key, value); },
      removeItem: (key: string) => { values.delete(key); },
    };
    const browserEvents = new EventTarget();
    const unauthorized = vi.fn();

    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('window', browserEvents);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      status: 401,
      json: async () => ({ message: 'Unauthenticated.' }),
    }));
    browserEvents.addEventListener('rd:unauthorized', unauthorized);
    tokenStore.set('expired-token');

    await expect(api('GET', '/payments/3')).rejects.toMatchObject({ status: 401 });

    expect(tokenStore.get()).toBeNull();
    expect(unauthorized).toHaveBeenCalledOnce();
  });

  it('keeps the mock payment OTP flow in the same states as the backend', async () => {
    const { mission } = await mockRequest('POST', '/offers/504/accept', { body: {} }) as {
      mission: { id: number };
    };
    const payment = await mockRequest('POST', '/payments', { body: { mission_id: mission.id } }) as {
      id: number;
      status: string;
    };

    expect(payment.status).toBe('initie');
    await expect(mockRequest('POST', `/payments/${payment.id}/resend-otp`, {})).resolves.toMatchObject({
      otp_code: '482915',
    });

    const verified = await mockRequest('POST', `/payments/${payment.id}/verify-otp`, {
      body: { otp_code: '482915' },
    }) as { status: string };
    expect(verified.status).toBe('attente_fonds');
    await expect(mockRequest('POST', `/payments/${payment.id}/resend-otp`, {})).rejects.toMatchObject({
      status: 409,
    });
  });
});
