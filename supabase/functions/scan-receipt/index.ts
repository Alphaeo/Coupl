// Lit une photo de ticket de caisse et renvoie montant, magasin, date et catégorie proposée.
// L'app pré-remplit le formulaire ; rien n'est enregistré ici.
import { withSupabase } from 'npm:@supabase/server@1';
import { generate } from '../_shared/gemini.ts';
import { useQuota } from '../_shared/quota.ts';

const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']; // lisent les images

export default {
  fetch: withSupabase({ auth: 'user' }, async (req, ctx) => {
    const body = await req.json().catch(() => null);
    const image = body?.image;
    if (typeof image !== 'string' || image.length < 100 || image.length > 6_000_000) {
      return Response.json({ error: 'image requise (JPEG base64, 4 Mo max)' }, { status: 400 });
    }
    const categories: string[] = (Array.isArray(body.categories) ? body.categories : [])
      .filter((x: unknown) => typeof x === 'string').slice(0, 50).map((x: string) => x.slice(0, 60));
    const over = await useQuota(ctx.supabase, 'scan');
    if (over) return over;

    const prompt = `Lis ce ticket de caisse. Réponds uniquement par un objet JSON :
{"amount": total payé en euros (nombre), "merchant": nom du magasin, "date": "AAAA-MM-JJ" ou null,
 "category": exactement une de ces catégories ou null : ${JSON.stringify(categories)}}`;
    const text = await generate(MODELS, {
      contents: [{ role: 'user', parts: [{ inlineData: { mimeType: 'image/jpeg', data: image } }, { text: prompt }] }],
      generationConfig: { temperature: 0, maxOutputTokens: 2048, responseMimeType: 'application/json' },
    }, 'scan');
    if (text === null) return Response.json({ error: 'Lecture indisponible pour le moment.' }, { status: 502 });

    let raw: Record<string, unknown> = {};
    try { raw = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim()); } catch { /* unreadable: empty result */ }
    const amount = typeof raw.amount === 'number' ? raw.amount : Number(String(raw.amount ?? '').replace(',', '.'));
    return Response.json({
      amount_cents: Number.isFinite(amount) && amount > 0 && amount < 100000 ? Math.round(amount * 100) : null,
      merchant: typeof raw.merchant === 'string' ? raw.merchant.slice(0, 80) : null,
      date: typeof raw.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : null,
      category: typeof raw.category === 'string' && categories.includes(raw.category) ? raw.category : null,
    });
  }),
};
