const pad = (n: number) => String(n).padStart(2, '0');

// Local calendar date as YYYY-MM-DD (not toISOString, which shifts to UTC).
export const isoDay = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const monthStart = (d = new Date()) => isoDay(new Date(d.getFullYear(), d.getMonth(), 1));

// Monday 00:00 local time of the week containing d.
export function weekStart(d = new Date()): Date {
  const m = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  m.setDate(m.getDate() - ((m.getDay() + 6) % 7));
  return m;
}

// Days to draw for a month grid starting on Monday: leading nulls, then 1..n.
export function monthGrid(year: number, month: number): (number | null)[] {
  const lead = (new Date(year, month, 1).getDay() + 6) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  return [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
}

export const MONTHS = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet',
  'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];

// HH:MM, 24h.
export const TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;
