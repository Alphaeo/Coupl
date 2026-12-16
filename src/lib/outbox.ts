import 'expo-sqlite/localStorage/install';
import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { supabase } from './supabase';

// Expenses typed without network wait here (persisted) and are sent when the app is back online.
type Row = Record<string, unknown> & { id: string };
const KEY = 'outbox';
let items: Row[] = JSON.parse(localStorage.getItem(KEY) ?? '[]');
const listeners = new Set<() => void>();
const save = (next: Row[]) => { items = next; localStorage.setItem(KEY, JSON.stringify(items)); listeners.forEach((f) => f()); };
export const usePending = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => items.length);

export const isOffline = (e: { message: string }) => /network request failed|failed to fetch|network/i.test(e.message);

// Client-side id: a retry after a lost response can't create the expense twice (upsert ignores it).
export const newId = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
  const r = (Math.random() * 16) | 0;
  return (ch === 'x' ? r : (r & 3) | 8).toString(16);
});

export const queue = (row: Row) => save([...items, row]);

let flushing = false;
// ponytail: rows refused for another reason than the network (RLS, check) stay queued; shown as pending.
export async function flush() {
  if (flushing || !items.length) return;
  flushing = true;
  const batch = items;
  const { error } = await supabase.from('expenses').upsert(batch, { onConflict: 'id', ignoreDuplicates: true });
  if (!error) save(items.filter((x) => !batch.includes(x)));
  flushing = false;
}

AppState.addEventListener('change', (s) => { if (s === 'active') flush(); });
