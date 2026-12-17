import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { Alert } from 'react-native';
import { thud } from './feedback';
import { t } from './i18n';
import { isOffline } from './outbox';
import { supabase } from './supabase';

type Row = { id: string } & Record<string, unknown>;
type Linked = { table: string; rows: Row[] }[];
type Pending = { id: number; label: string; restore: () => Promise<unknown> };

// The last deletion, offered for undo by <UndoBar /> for a few seconds.
let pending: Pending | null = null;
const listeners = new Set<() => void>();
const set = (p: Pending | null) => { pending = p; listeners.forEach((f) => f()); };
export const useUndo = () =>
  useSyncExternalStore((f) => { listeners.add(f); return () => { listeners.delete(f); }; }, () => pending);
export const dismissUndo = (id: number) => { if (pending?.id === id) set(null); };

// Deletes a row; undo inserts it back with the same id. `linked` lists rows the delete cascades to
// or detaches (set null), fetched before the delete and upserted back on undo.
export async function removeWithUndo(table: string, row: Row, label: string, linked?: () => Promise<Linked>) {
  thud();
  const extra = (await linked?.()) ?? [];
  const { error } = await supabase.from(table).delete().eq('id', row.id);
  if (error) return Alert.alert(error.message);
  set({
    id: Date.now(), label,
    restore: async () => {
      await supabase.from(table).insert(row);
      for (const l of extra) if (l.rows.length) await supabase.from(l.table).upsert(l.rows);
    },
  });
}

export async function undo() {
  const p = pending;
  set(null);
  await p?.restore();
}

// For quick writes (tick, toggle, amount): a failure is shown instead of being silently lost.
export function save(p: PromiseLike<{ error: { message: string } | null }>) {
  p.then(({ error }) => {
    if (!error) return;
    thud();
    Alert.alert(t('saveFailed'), isOffline(error) ? t('saveOffline') : error.message);
  });
}

// Long-press menu shared by every list: edit (generic /edit screen) or delete with undo.
export function itemMenu(table: string, row: Row, label: string,
  opts: { linked?: () => Promise<Linked>; editable?: boolean; onDelete?: () => void } = {}) {
  Alert.alert(label, undefined, [
    { text: t('cancel'), style: 'cancel' },
    { text: t('delete'), style: 'destructive', onPress: opts.onDelete ?? (() => { removeWithUndo(table, row, label, opts.linked); }) },
    ...(opts.editable === false ? [] : [{ text: t('edit'), onPress: () => router.push({ pathname: '/edit', params: { table, id: row.id } }) }]),
  ]);
}
