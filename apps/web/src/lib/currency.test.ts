import { describe, expect, it } from 'vitest';
import { calcDiscountPercent, formatPaise } from './currency';

describe('UNRULED Currency Helpers (Integer Paise)', () => {
  it('formats paise into clean Indian Rupee currency strings', () => {
    expect(formatPaise(179900)).toBe('₹1,799');
    expect(formatPaise(429900)).toBe('₹4,299');
    expect(formatPaise(199950)).toBe('₹1,999.50');
  });

  it('computes accurate integer discount percentage', () => {
    expect(calcDiscountPercent(249900, 179900)).toBe(28);
    expect(calcDiscountPercent(150000, 150000)).toBe(0);
    expect(calcDiscountPercent(100000, 120000)).toBe(0);
  });
});
