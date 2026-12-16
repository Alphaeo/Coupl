import { useCallback, useEffect, useId, useState } from 'react';
import { supabase } from './supabase';

type Table = 'expenses' | 'chores' | 'budget_categories' | 'events' | 'members' | 'groceries' | 'couples' | 'recurring' | 'goals' | 'goal_deposits' | 'documents' | 'offers';

// Loads rows and reloads them whenever the partner (or I) change the table.
export function useLive<T>(table: Table, query: () => PromiseLike<{ data: T[] | null }>) {
  const [rows, setRows] = useState<T[]>([]);
  const [loaded, setLoaded] = useState(false);
  const id = useId(); // several screens watch the same table: one channel each
  const reload = useCallback(() => { query().then((r) => { setRows(r.data ?? []); setLoaded(true); }); }, [query]);

  useEffect(() => {
    reload();
    const ch = supabase.channel(`${table}:${id}`)
      .on('postgres_changes', { event: '*', schema: 'public', table }, reload)
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [table, id, reload]);

  return { rows, loaded, reload };
}
