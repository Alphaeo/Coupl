import { useCallback, useEffect, useState } from 'react';
import { supabase } from './supabase';

// Loads rows and reloads them whenever the partner (or I) change the table.
export function useLive<T>(table: 'expenses' | 'chores', query: () => PromiseLike<{ data: T[] | null }>) {
  const [rows, setRows] = useState<T[]>([]);
  const reload = useCallback(() => { query().then((r) => setRows(r.data ?? [])); }, [query]);

  useEffect(() => {
    reload();
    const ch = supabase.channel(table)
      .on('postgres_changes', { event: '*', schema: 'public', table }, reload)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [table, reload]);

  return { rows, reload };
}
