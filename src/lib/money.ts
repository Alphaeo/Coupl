import type { Expense } from './supabase';

// Display locale, set by i18n (kept here so this file stays free of app imports).
export const fmt = { locale: 'fr-FR' };

export const euros = (cents: number) =>
  (cents / 100).toLocaleString(fmt.locale, { style: 'currency', currency: 'EUR' });

// "12,50" or "12.5" -> 1250. null if not a positive amount.
export function parseCents(input: string): number | null {
  const n = Number(input.replace(',', '.').trim());
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.round(n * 100);
}

// 50/50 split. > 0: `me` is owed that amount by the partner; < 0: `me` owes it.
// ponytail: fixed 50/50, add a per-expense share column for income-based splits.
export function balance(expenses: Expense[], me: string): number {
  let b = 0;
  for (const e of expenses) b += (e.paid_by === me ? 1 : -1) * e.amount_cents / 2;
  return Math.round(b);
}
