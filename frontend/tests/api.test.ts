import { describe, expect, it } from 'vitest';
import { ApiError, normalizeUser } from '../src/api/client';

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
});
