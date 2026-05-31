import { describe, it, expect } from 'vitest';

function isEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

describe('validation', () => {
  it('acepta un email válido', () => {
    expect(isEmail('maria@example.com')).toBe(true);
  });

  it('rechaza un email inválido', () => {
    expect(isEmail('bad-email')).toBe(false);
  });
});
