import { isValidCpf, normalizeCpf } from './cpf.js';

describe('CPF validation', () => {
  it('normalizes formatted CPF by stripping dots, hyphens, and outer spaces', () => {
    expect(normalizeCpf(' 529.982.247-25 ')).toBe('52998224725');
    expect(normalizeCpf('11144477735')).toBe('11144477735');
  });

  it('accepts valid CPFs with and without punctuation (after normalizeCpf)', () => {
    expect(isValidCpf(normalizeCpf('529.982.247-25'))).toBe(true);
    expect(isValidCpf(normalizeCpf('52998224725'))).toBe(true);
    expect(isValidCpf(normalizeCpf('111.444.777-35'))).toBe(true);
  });

  it('rejects CPFs with wrong first or second check digit', () => {
    expect(isValidCpf('52998224735')).toBe(false);
    expect(isValidCpf('52998224726')).toBe(false);
  });

  it.each([
    '00000000000',
    '11111111111',
    '22222222222',
    '55555555555',
    '99999999999',
  ])('rejects all-equal digits (%s)', (digits) => {
    expect(isValidCpf(digits)).toBe(false);
  });

  it.each(['1234567890', '123456789012', '', '5299822472a'])(
    'rejects wrong length or non-digit strings (%j)',
    (invalid) => {
      expect(isValidCpf(invalid)).toBe(false);
    },
  );
});
