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

export type Split = { split_mode: 'equal' | 'income' | 'custom'; split_pct: number; split_owner: string | null };

// Share of each expense that `me` should bear, 0..1.
export function myShare(split: Split, me: string, mySalary: number, partnerSalary: number): number {
  if (split.split_mode === 'income') {
    const total = mySalary + partnerSalary;
    return total > 0 ? mySalary / total : 0.5;
  }
  if (split.split_mode === 'custom') return split.split_owner === me ? split.split_pct / 100 : 1 - split.split_pct / 100;
  return 0.5;
}

// > 0: `me` is owed that amount by the partner; < 0: `me` owes it.
export function balance(expenses: Expense[], me: string, share = 0.5): number {
  let b = 0;
  for (const e of expenses) {
    if (!e.paid_by) continue; // paid by a former member: nobody owes it anymore
    b += e.paid_by === me ? e.amount_cents * (1 - share) : -e.amount_cents * share;
  }
  return Math.round(b);
}
