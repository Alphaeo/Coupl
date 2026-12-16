// Conseiller du couple : lit les données du couple (sous RLS de l'appelant) et interroge Gemma via Google AI Studio.
// La clé GEMINI_API_KEY vit uniquement ici (secret Supabase), jamais dans l'app.
import { withSupabase } from 'npm:@supabase/server@1';

// Si le premier est saturé (503) ou limité (429), on tente le suivant.
const MODELS = ['gemma-4-26b-a4b-it', 'gemma-4-31b-it', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
const MAX_MESSAGES = 10; // Gemma : 16k tokens/min en entrée

const SYSTEM = `Tu es le conseiller bienveillant d'un couple, dans l'app Coupl.
Tu aides sur le budget, la répartition des tâches ménagères, les idées de sorties et l'organisation.
Réponds en {LANG}, de façon concrète et courte (quelques phrases ou une petite liste).
Appuie-toi sur leurs données ci-dessous (montants en euros). Ne juge pas, reste équitable entre les deux.
Tu n'es pas conseiller financier agréé : pour les placements ou crédits, reste général.
Données du couple :
`;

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

    // API native Gemini : seule voie documentée pour Gemma (l'endpoint compatible OpenAI ne la cite pas).
    const payload = JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM.replace('{LANG}', LANGS[body.lang] ?? LANGS.fr) + context }] },
      contents: history.map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] })),
      // La réflexion du modèle consomme le budget de sortie : on la coupe et on laisse de la marge.
      generationConfig: { temperature: 0.5, maxOutputTokens: 2048, thinkingConfig: { thinkingLevel: 'minimal' } },
    });
    let res!: Response;
    for (const model of MODELS) {
      res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'x-goog-api-key': Deno.env.get('GEMINI_API_KEY') ?? '', 'Content-Type': 'application/json' },
        body: payload,
      });
      if (res.status !== 503 && res.status !== 429) break;
      console.error('gemini', model, res.status, await res.text());
    }
    if (!res.ok) {
      if (!res.bodyUsed) console.error('gemini', res.status, await res.text());
      return Response.json({ error: 'Le conseiller est indisponible pour le moment.' }, { status: 502 });
    }
    const data = await res.json();
    const parts: { text?: string; thought?: boolean }[] = data.candidates?.[0]?.content?.parts ?? [];
    const reply = parts.filter((p) => !p.thought).map((p) => p.text ?? '').join('').trim();
    if (!reply) console.error('gemini vide', data.modelVersion, data.candidates?.[0]?.finishReason, JSON.stringify(data.promptFeedback ?? {}));
    return Response.json({ reply });
  }),
};
