import { SLUG_REGEX, slugify } from './slugify.js';

describe('slugify', () => {
  it('converts product and category names into lowercase kebab-case slugs', () => {
    expect(slugify('Vestido Midi')).toBe('vestido-midi');
    expect(slugify('Camiseta Básica de Algodão')).toBe(
      'camiseta-basica-de-algodao',
    );
    expect(slugify('O Boticário - Floratta Blue 75ml')).toBe(
      'o-boticario-floratta-blue-75ml',
    );
  });

  it('trims leading and trailing punctuation and collapses repeated separators', () => {
    expect(slugify('  --- Perfume & Colônia !!!  ')).toBe('perfume-colonia');
    expect(slugify('A___B   C')).toBe('a-b-c');
  });

  it('returns an empty string when no alphanumeric characters exist', () => {
    expect(slugify('   !!! ---   ')).toBe('');
  });

  it('matches SLUG_REGEX for valid slugs and rejects invalid ones', () => {
    expect(SLUG_REGEX.test('vestido-midi')).toBe(true);
    expect(SLUG_REGEX.test('kit-2-pecas')).toBe(true);
    expect(SLUG_REGEX.test('Vestido-Midi')).toBe(false);
    expect(SLUG_REGEX.test('-vestido')).toBe(false);
    expect(SLUG_REGEX.test('vestido-')).toBe(false);
    expect(SLUG_REGEX.test('vestido--midi')).toBe(false);
    expect(SLUG_REGEX.test('')).toBe(false);
  });
});
