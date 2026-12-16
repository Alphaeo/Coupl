// Conseiller du couple : lit les données du couple (sous RLS de l'appelant) et interroge Gemma via Google AI Studio.
// La clé GEMINI_API_KEY vit uniquement ici (secret Supabase), jamais dans l'app.
import { withSupabase } from 'npm:@supabase/server@1';
import { generate } from '../_shared/gemini.ts';
import { useQuota } from '../_shared/quota.ts';

// Si le premier est saturé (503) ou limité (429), on tente le suivant.
const MODELS = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const MAX_MESSAGES = 10; // Gemma : 16k tokens/min en entrée

const SYSTEM = `Tu es le conseiller bienveillant d'un couple, dans l'app Coupl.
Tu aides sur le budget, la répartition des tâches ménagères, les idées de sorties et l'organisation.
Réponds en {LANG}, de façon concrète et courte (quelques phrases ou une petite liste).
Appuie-toi sur leurs données ci-dessous (montants en euros). Ne juge pas, reste équitable entre les deux.
Tu n'es pas conseiller financier agréé : pour les placements ou crédits, reste général.
Si une action concrète les aiderait, propose-en au plus 3 tout à la fin, dans un bloc <actions>[...]</actions> (JSON).
Elles ne s'appliquent que si le couple clique sur « Accepter ». Types possibles (montants en euros) :
{"type":"set_limit","category":"nom exact d'une catégorie existante ou nouvelle","amount":150}
{"type":"add_chore","title":"...","category":"Cuisine|Ménage|Linge|Courses|Admin|Maison","weekly":true}
{"type":"add_event","title":"...","day":"AAAA-MM-JJ","at":"HH:MM ou null"}
{"type":"add_goal","name":"...","amount":1500,"due":"AAAA-MM-JJ ou null"}
N'ajoute ce bloc que si c'est vraiment utile, et ne le mentionne pas dans le texte.
Données du couple :
`;

const CHORE_CATS = ['Cuisine', 'Ménage', 'Linge', 'Courses', 'Admin', 'Maison'];
const str = (v: unknown, max: number) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const isoDate = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const cents = (v: unknown) => (typeof v === 'number' && v > 0 && v < 1e7 ? Math.round(v * 100) : null);

// The model's actions are untrusted: keep only well-formed ones, normalised, at most 3.
function cleanActions(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 3).flatMap((a) => {
    if (a?.type === 'set_limit' && str(a.category, 60) && cents(a.amount)) {
      return [{ type: 'set_limit', category: str(a.category, 60), amount_cents: cents(a.amount) }];
    }
    if (a?.type === 'add_chore' && str(a.title, 100)) {
      return [{ type: 'add_chore', title: str(a.title, 100), category: CHORE_CATS.includes(a.category) ? a.category : 'Maison', weekly: a.weekly === true }];
    }
    if (a?.type === 'add_event' && str(a.title, 100) && isoDate(a.day)) {
      const at = typeof a.at === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(a.at) ? a.at : null;
      return [{ type: 'add_event', title: str(a.title, 100), day: isoDate(a.day), at }];
    }
    if (a?.type === 'add_goal' && str(a.name, 80) && cents(a.amount)) {
      return [{ type: 'add_goal', name: str(a.name, 80), amount_cents: cents(a.amount), due: isoDate(a.due) }];
    }
    return [];
  });
}

type Msg = { role: 'user' | 'assistant'; content: string };
const LANGS: Record<string, string> = { fr: 'français', en: 'anglais (English)', ko: 'coréen (한국어)' };

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const body = await req.json().catch(() => null);
    if (!Array.isArray(body?.messages)) return Response.json({ error: 'messages requis' }, { status: 400 });
    const history: Msg[] = body.messages
      .filter((m: Msg) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-MAX_MESSAGES)
      .map((m: Msg) => ({ role: m.role, content: m.content.slice(0, 2000) }));

    const db = ctx.supabase; // RLS: only this couple's rows
    const over = await useQuota(db, 'advisor');
    if (over) return over;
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

    const text = await generate(MODELS, {
      systemInstruction: { parts: [{ text: SYSTEM.replace('{LANG}', LANGS[body.lang] ?? LANGS.fr) + context }] },
      contents: history.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      // La réflexion du modèle consomme le budget de sortie : on la coupe et on laisse de la marge.
      generationConfig: { temperature: 0.5, maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: 'minimal' } },
    }, 'advisor');
    if (text === null) return Response.json({ error: 'Le conseiller est indisponible pour le moment.' }, { status: 502 });

    const block = text.match(/<actions>([\s\S]*?)<\/actions>/);
    let actions: unknown[] = [];
    try { actions = block ? cleanActions(JSON.parse(block[1].replace(/```(json)?/g, ''))) : []; } catch { /* malformed: no actions */ }
    return Response.json({ reply: text.replace(/<actions>[\s\S]*?(<\/actions>|$)/, '').trim(), actions });
  }),
};
