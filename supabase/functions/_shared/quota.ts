// Daily AI quota per couple, so one account can't use up the shared Google free tier.
// Runs under the caller's RLS: the row counts and lands in their own couple only.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2';

export const LIMITS = { advisor: 30, scan: 20 } as const;

// Returns a 429 Response when the quota is used up, otherwise records the call and returns null.
export async function useQuota(db: SupabaseClient, kind: keyof typeof LIMITS): Promise<Response | null> {
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  const { data: couple } = await db.rpc('my_couple_id');
  const { count, error } = await db.from('ai_usage').select('id', { count: 'exact', head: true })
    .eq('kind', kind).gte('created_at', since.toISOString());
  if (error || !couple) return Response.json({ error: 'quota indisponible' }, { status: 500 });
  if ((count ?? 0) >= LIMITS[kind]) {
    return Response.json({ error: 'quota', limit: LIMITS[kind] }, { status: 429 });
  }
  await db.from('ai_usage').insert({ couple_id: couple, kind });
  return null;
}
