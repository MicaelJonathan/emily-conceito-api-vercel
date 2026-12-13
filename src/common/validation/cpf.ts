export function normalizeCpf(input: string): string {
  return input.trim().replace(/[.-]/g, '');
}

function computeCpfCheckDigit(digits: string, length: number): number {
  let sum = 0;
  for (let i = 0; i < length; i++) {
    sum += Number(digits[i]) * (length + 1 - i);
  }
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}

export function isValidCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits)) {
    return false;
  }

  if (/^(\d)\1{10}$/.test(digits)) {
    return false;
  }

  const firstCheckDigit = computeCpfCheckDigit(digits, 9);
  if (firstCheckDigit !== Number(digits[9])) {
    return false;
  }

  const secondCheckDigit = computeCpfCheckDigit(digits, 10);
  return secondCheckDigit === Number(digits[10]);
}
