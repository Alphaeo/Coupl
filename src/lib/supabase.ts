import 'expo-sqlite/localStorage/install';
import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';
import type { Split } from './money';

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  {
    auth: {
      storage: localStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
);

AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});

export type Member = { user_id: string; name: string; salary_cents: number };
export type Category = { id: string; name: string; icon: string; limit_cents: number };
export type Expense = {
  id: string;
  paid_by: string;
  amount_cents: number;
  category_id: string | null;
  note: string | null;
  spent_on: string;
};
export type Chore = {
  id: string; title: string; category: string; weekly: boolean;
  assigned_to: string | null; done_at: string | null;
};
export type CalendarEvent = {
  id: string; title: string; day: string; at: string | null; who: string | null;
  kind: string | null; place: string | null; notes: string | null;
};
export type Grocery = { id: string; item: string; done: boolean };
export type CoupleSettings = Split & { settled_at: string | null };
export type Recurring = {
  id: string; label: string; amount_cents: number; category_id: string | null; paid_by: string; day: number;
};
