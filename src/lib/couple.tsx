import { createContext, useContext } from 'react';
import { t } from './i18n';
import type { Member } from './supabase';

export type Couple = { coupleId: string; inviteCode: string; inviteExpiresAt?: string; me: Member; partner?: Member; reload?: () => void };

export const CoupleContext = createContext<Couple | null>(null);

export const useCouple = () => useContext(CoupleContext)!;

// Six person colours; without a choice, the lower user id gets blue and the other coral, so both phones agree.
export const PERSON_COLORS = ['#1E5BD8', '#E0644F', '#2F9E6B', '#7B61C4', '#D08A1E', '#D6487E'];
export function colorOf(couple: Couple, userId: string | null): string | null {
  const m = userId === couple.me.user_id ? couple.me : userId === couple.partner?.user_id ? couple.partner : null;
  if (!m) return null;
  if (m.color) return m.color;
  const other = m === couple.me ? couple.partner : couple.me;
  return !other || m.user_id < other.user_id ? PERSON_COLORS[0] : PERSON_COLORS[1];
}

// Rotating weekly chores: assigned_to holds the assignee of even weeks; odd weeks go to the other person.
export function assigneeOf(couple: Couple, chore: { weekly: boolean; rotate: boolean; assigned_to: string | null }, week: number) {
  if (!chore.weekly || !chore.rotate || !chore.assigned_to || !couple.partner || week % 2 === 0) return chore.assigned_to;
  return chore.assigned_to === couple.me.user_id ? couple.partner.user_id : couple.me.user_id;
}

export const nameOf = (couple: Couple, userId: string | null) =>
  userId === couple.me.user_id ? couple.me.name
  : userId === couple.partner?.user_id ? couple.partner.name
  : t('nobody');

// Payer of an expense: null once that person deleted their account.
export const payerOf = (couple: Couple, userId: string | null) => (userId ? nameOf(couple, userId) : t('formerMember'));
