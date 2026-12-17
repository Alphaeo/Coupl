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

export type Member = { user_id: string; name: string; salary_cents: number; color?: string | null };
export type Category = { id: string; name: string; icon: string; limit_cents: number };
export type Expense = {
  id: string;
  paid_by: string | null; // null = former member (account deleted)
  amount_cents: number;
  category_id: string | null;
  note: string | null;
  spent_on: string;
};
export type Chore = {
  id: string; title: string; category: string; weekly: boolean; rotate: boolean;
  assigned_to: string | null; done_at: string | null;
};
export type CalendarEvent = {
  id: string; title: string; day: string; at: string | null; who: string | null;
  kind: string | null; place: string | null; notes: string | null;
};
export type Grocery = { id: string; item: string; done: boolean };
export type CoupleSettings = Split & { settled_at: string | null };
export type Recurring = {
  id: string; label: string; amount_cents: number; category_id: string | null; paid_by: string | null; day: number;
  kind: string; ends_on: string | null; prev_amount_cents: number | null; price_changed_on: string | null;
};
export type Doc = { id: string; title: string; kind: string; expires_on: string | null; path: string | null; mime: string | null };
export type Goal = { id: string; name: string; target_cents: number; due_on: string | null };
export type GoalDeposit = { id: string; goal_id: string; member_id: string | null; amount_cents: number; created_at: string };
