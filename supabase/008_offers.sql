-- Offres partenaires (affiliation). À exécuter dans le SQL Editor de Supabase (après 007).
-- Les offres se gèrent depuis le tableau de bord Supabase (Table Editor) : les utilisateurs ne peuvent que les lire.
-- Mode d'emploi : OFFERS.md

create table offers (
  id uuid primary key default gen_random_uuid(),
  partner text not null check (length(partner) between 1 and 60),
  title text not null check (length(title) between 1 and 100),
  description text check (length(description) <= 300),
  gain text check (length(gain) <= 60), -- ex. « jusqu'à 200 €/an d'économie »
  url text not null check (url ~ '^https://'), -- lien suivi fourni par la plateforme d'affiliation
  lang text check (lang in ('fr', 'en', 'ko')), -- null = toutes les langues
  -- Ciblage (calculé sur le téléphone, rien n'est envoyé) : un type de dépense récurrente OU une catégorie de budget.
  target_kind text, -- housing, energy, internet, phone, insurance, video, music, cloud, sport, transport, credit
  target_category text, -- mot contenu dans le nom de la catégorie, ex. « courses »
  min_cents int not null default 0, -- montant mensuel à partir duquel l'offre est jugée pertinente
  sort int not null default 0, -- plus grand = plus haut
  active boolean not null default true,
  ends_on date,
  created_at timestamptz not null default now()
);
alter table offers enable row level security;
create policy "read live offers" on offers for select to authenticated
  using (active and (ends_on is null or ends_on >= current_date));
grant select on offers to authenticated;

-- Clics : on peut seulement en ajouter (ni lire, ni modifier). Comptés depuis le tableau de bord.
create table offer_clicks (
  id bigint generated always as identity primary key,
  offer_id uuid not null references offers(id) on delete cascade,
  couple_id uuid not null default my_couple_id() references couples(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table offer_clicks enable row level security;
create policy "add own clicks" on offer_clicks for insert to authenticated with check (couple_id = my_couple_id());
grant insert on offer_clicks to authenticated;

-- Clics par offre (à lancer dans le SQL Editor) :
-- select o.partner, o.title, count(c.id) as clics, count(distinct c.couple_id) as couples
-- from offers o left join offer_clicks c on c.offer_id = o.id group by o.id order by clics desc;
