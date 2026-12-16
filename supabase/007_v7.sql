-- v7 : quota IA, coffre de documents, abonnements et contrats. À exécuter dans le SQL Editor de Supabase (après 006).

-- Quota IA : chaque appel au conseiller ou au scan laisse une ligne ; les Edge Functions comptent celles du jour.
create table ai_usage (
  id bigint generated always as identity primary key,
  couple_id uuid not null references couples(id) on delete cascade,
  kind text not null check (kind in ('advisor', 'scan')),
  created_at timestamptz not null default now()
);
create index on ai_usage (couple_id, created_at);
alter table ai_usage enable row level security;
-- Lecture et ajout seulement : on ne peut pas effacer ses compteurs.
create policy "own couple read" on ai_usage for select to authenticated using (couple_id = my_couple_id());
create policy "own couple add" on ai_usage for insert to authenticated with check (couple_id = my_couple_id());
grant select, insert on ai_usage to authenticated;

-- Coffre de documents : métadonnées ici, fichiers dans le bucket privé « documents » sous <couple_id>/...
create table documents (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples(id) on delete cascade,
  title text not null check (length(title) between 1 and 100),
  kind text not null default 'other',
  expires_on date, -- échéance (fin de bail, contrôle technique, fin de garantie...)
  path text, -- chemin dans le bucket ; null = simple rappel sans fichier
  mime text,
  created_at timestamptz not null default now()
);
alter table documents enable row level security;
create policy "own couple" on documents for all to authenticated
  using (couple_id = my_couple_id()) with check (couple_id = my_couple_id());
grant select, insert, update, delete on documents to authenticated;

insert into storage.buckets (id, name, public, file_size_limit)
values ('documents', 'documents', false, 10485760) -- 10 Mo
on conflict (id) do nothing;
-- Le premier dossier du chemin doit être le couple de l'utilisateur.
create policy "couple documents" on storage.objects for all to authenticated
  using (bucket_id = 'documents' and (storage.foldername(name))[1] = my_couple_id()::text)
  with check (bucket_id = 'documents' and (storage.foldername(name))[1] = my_couple_id()::text);

-- Abonnements et contrats : on enrichit les dépenses récurrentes.
alter table recurring
  add column kind text not null default 'other',
  add column ends_on date, -- fin d'engagement / échéance du contrat
  add column prev_amount_cents int, -- ancien prix, rempli automatiquement quand le montant change
  add column price_changed_on date;

create or replace function track_price() returns trigger language plpgsql as $$
begin
  if new.amount_cents <> old.amount_cents then
    new.prev_amount_cents := old.amount_cents;
    new.price_changed_on := current_date;
  end if;
  return new;
end $$;
create trigger track_price before update on recurring for each row execute function track_price();

alter publication supabase_realtime add table documents;
