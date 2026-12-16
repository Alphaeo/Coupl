// Offer targeting, computed on the phone: the couple's spending never leaves it.
export type Offer = {
  id: string; partner: string; title: string; description: string | null; gain: string | null; url: string;
  lang: string | null; target_kind: string | null; target_category: string | null; min_cents: number; sort: number; ends_on: string | null;
};
export type Why = { kind: string } | { category: string } | null;

// Returns the offers for this language, the relevant ones first (each with why it matched), then the rest.
export function matchOffers(
  offers: Offer[], lang: string,
  recurring: { kind: string; amount_cents: number }[],
  spentByCategory: { name: string; cents: number }[],
): { offer: Offer; why: Why }[] {
  return offers
    .filter((o) => !o.lang || o.lang === lang)
    .map((o) => {
      let why: Why = null;
      if (o.target_kind) {
        const sum = recurring.filter((r) => r.kind === o.target_kind).reduce((n, r) => n + r.amount_cents, 0);
        if (sum > 0 && sum >= o.min_cents) why = { kind: o.target_kind };
      } else if (o.target_category) {
        const word = o.target_category.toLowerCase();
        const hit = spentByCategory.find((k) => k.name.toLowerCase().includes(word) && k.cents > 0 && k.cents >= o.min_cents);
        if (hit) why = { category: hit.name };
      }
      return { offer: o, why };
    })
    .sort((a, b) => Number(!!b.why) - Number(!!a.why) || b.offer.sort - a.offer.sort);
}
