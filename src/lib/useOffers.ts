import 'expo-sqlite/localStorage/install';
import { useCallback, useSyncExternalStore } from 'react';
import { monthStart } from './dates';
import { getLang } from './i18n';
import { matchOffers, type Offer } from './offers';
import { supabase, type Category, type Expense, type Recurring } from './supabase';
import { useLive } from './useLive';

// "Personalised offers" setting (on by default). Off: no targeting and no offer outside the Offers page.
const listeners = new Set<() => void>();
let personal = localStorage.getItem('offersPersonal') !== 'off';
export const usePersonalOffers = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => personal);
export function setPersonalOffers(on: boolean) {
  personal = on;
  localStorage.setItem('offersPersonal', on ? 'on' : 'off');
  listeners.forEach((f) => f());
}

// Live offers, matched against this month's spending and the recurring expenses.
export function useOffers() {
  const on = usePersonalOffers();
  const offerQuery = useCallback(() => supabase.from('offers').select('*').order('sort', { ascending: false }), []);
  const recQuery = useCallback(() => supabase.from('recurring').select('*'), []);
  const catQuery = useCallback(() => supabase.from('budget_categories').select('*'), []);
  const expQuery = useCallback(() => supabase.from('expenses').select('*').gte('spent_on', monthStart()), []);
  const { rows: offers, loaded } = useLive<Offer>('offers', offerQuery);
  const { rows: recurring } = useLive<Recurring>('recurring', recQuery);
  const { rows: cats } = useLive<Category>('budget_categories', catQuery);
  const { rows: expenses } = useLive<Expense>('expenses', expQuery);
  const spent = cats.map((k) => ({ name: k.name, cents: expenses.filter((e) => e.category_id === k.id).reduce((n, e) => n + e.amount_cents, 0) }));
  const matched = matchOffers(offers, getLang(), on ? recurring : [], on ? spent : []);
  return { matched, loaded, personal: on };
}
