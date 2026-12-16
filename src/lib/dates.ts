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

// Week number counted from the first Monday after the epoch (5 Jan 1970); round() absorbs DST and time zones.
export const weekIndex = (d = new Date()) => Math.round((weekStart(d).getTime() - 4 * 86400000) / (7 * 86400000));

// HH:MM, 24h.
export const TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;

// "31/12/2027" -> "2027-12-31"; null unless it is a real calendar date.
export function parseDay(input: string): string | null {
  const m = input.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return d.getDate() === +m[1] && d.getMonth() === +m[2] - 1 ? isoDay(d) : null;
}

// "2027-12-31" -> "31/12/2027" (the format parseDay reads back).
export const showDay = (iso: string) => iso.slice(0, 10).split('-').reverse().join('/');

// Whole days from today to an ISO date (negative once past).
export const daysUntil = (iso: string, now = new Date()) =>
  Math.round((new Date(iso + 'T00:00').getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000);
