// Conseiller du couple : lit les données du couple (sous RLS de l'appelant) et interroge Mistral.
// La clé MISTRAL_API_KEY vit uniquement ici (secret Supabase), jamais dans l'app.
import { withSupabase } from 'npm:@supabase/server@1';

const MODEL = 'mistral-small-latest';
const MAX_MESSAGES = 20;

const SYSTEM = `Tu es le conseiller bienveillant d'un couple, dans l'app Duo.
Tu aides sur le budget, la répartition des tâches ménagères, les idées de sorties et l'organisation.
Réponds en français, de façon concrète et courte (quelques phrases ou une petite liste).
Appuie-toi sur leurs données ci-dessous (montants en euros). Ne juge pas, reste équitable entre les deux.
Tu n'es pas conseiller financier agréé : pour les placements ou crédits, reste général.
Données du couple :
`;

type Msg = { role: 'user' | 'assistant'; content: string };

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const body = await req.json().catch(() => null);
    if (!Array.isArray(body?.messages)) return Response.json({ error: 'messages requis' }, { status: 400 });
    const history: Msg[] = body.messages
      .filter((m: Msg) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-MAX_MESSAGES)
      .map((m: Msg) => ({ role: m.role, content: m.content.slice(0, 2000) }));

    const db = ctx.supabase; // RLS: only this couple's rows
    const d = new Date();
    const monthStart = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
    const [members, categories, expenses, chores, events] = await Promise.all([
      db.from('members').select('name, salary_cents'),
      db.from('budget_categories').select('id, name, limit_cents'),
      db.from('expenses').select('amount_cents, category_id, note, spent_on').gte('spent_on', monthStart),
      db.from('chores').select('title, category, weekly, done_at, assigned_to'),
      db.from('events').select('title, day, at, kind, place').gte('day', d.toISOString().slice(0, 10)).order('day').limit(20),
    ]);
    const eur = (cents: number) => Math.round(cents) / 100;
    const context = JSON.stringify({
      aujourdhui: d.toISOString().slice(0, 10),
      revenus: members.data?.map((m) => ({ prenom: m.name, salaire: eur(m.salary_cents) })),
      budget_du_mois: categories.data?.map((k) => ({
        categorie: k.name,
        plafond: eur(k.limit_cents),
        depense: eur((expenses.data ?? []).filter((e) => e.category_id === k.id).reduce((t, e) => t + e.amount_cents, 0)),
      })),
      depenses_du_mois: expenses.data?.map((e) => ({ montant: eur(e.amount_cents), note: e.note, jour: e.spent_on })),
      taches: chores.data?.map((t) => ({ titre: t.title, categorie: t.category, hebdo: t.weekly, faite: !!t.done_at, assignee: !!t.assigned_to })),
      agenda_a_venir: events.data,
    });

    const res = await fetch('https://api.mistral.ai/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${Deno.env.get('MISTRAL_API_KEY')}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'system', content: SYSTEM + context }, ...history],
        temperature: 0.5,
        max_tokens: 700,
      }),
    });
    if (!res.ok) {
      console.error('mistral', res.status, await res.text());
      return Response.json({ error: 'Le conseiller est indisponible pour le moment.' }, { status: 502 });
    }
    const data = await res.json();
    return Response.json({ reply: data.choices?.[0]?.message?.content ?? '' });
  }),
};
