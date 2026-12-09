import { describe, expect, it } from 'vitest';
import { fcfa, isEmail, mmss, parseAmount, pad6 } from '../src/lib/format';

describe('format', () => {
  it('formate les montants en FCFA entiers', () => { expect(fcfa(12500)).toBe('12\u00a0500\u00a0FCFA'); });
  it('lit un montant saisi', () => { expect(parseAmount('2 500 000')).toBe(2500000); expect(parseAmount('abc')).toBe(0); });
  it('valide les e-mails', () => { expect(isEmail('a@b.co')).toBe(true); expect(isEmail('a@b')).toBe(false); });
  it('formate le compte à rebours', () => { expect(mmss(42)).toBe('00:42'); });
  it('complète le code à 6 cases', () => { expect(pad6(['4', '8'])).toEqual(['4', '8', '', '', '', '']); });
});
