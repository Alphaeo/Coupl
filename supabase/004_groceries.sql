-- v4 : liste de courses partagée. À exécuter dans le SQL Editor de Supabase.
create table groceries (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples(id) on delete cascade,
  item text not null check (length(item) between 1 and 200),
  done boolean not null default false,
  created_at timestamptz not null default now()
);

alter table groceries enable row level security;
create policy "own couple" on groceries for all to authenticated
  using (couple_id = my_couple_id()) with check (couple_id = my_couple_id());

grant select, insert, update, delete on groceries to authenticated;
alter publication supabase_realtime add table groceries;
