-- v2: salaires, catégories de budget, tâches par catégorie/hebdo, calendrier.
-- Run once in Supabase > SQL Editor, after schema.sql.

-- Salaires : chacun modifie uniquement sa propre ligne.
alter table members add column salary_cents int not null default 0 check (salary_cents >= 0);
create policy "update self" on members for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and couple_id = my_couple_id());

-- Catégories de budget avec un plafond mensuel.
create table budget_categories (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  name text not null,
  emoji text not null default '•',
  limit_cents int not null default 0 check (limit_cents >= 0),
  created_at timestamptz not null default now(),
  unique (couple_id, name)
);

-- Les dépenses pointent vers une catégorie (les anciennes catégories texte sont migrées).
alter table expenses add column category_id uuid references budget_categories on delete set null;
insert into budget_categories (couple_id, name)
  select distinct couple_id, category from expenses on conflict do nothing;
update expenses e set category_id = b.id
  from budget_categories b where b.couple_id = e.couple_id and b.name = e.category;
alter table expenses drop column category;

-- Tâches : catégorie, hebdomadaire (obligatoire chaque semaine), date de réalisation.
alter table chores add column category text not null default 'Maison';
alter table chores add column weekly boolean not null default false;
alter table chores add column done_at timestamptz;
update chores set done_at = now() where done;
alter table chores drop column done;

-- Calendrier commun. who = null : tous les deux.
create table events (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  title text not null,
  day date not null,
  at time,
  who uuid references members(user_id) on delete set null,
  created_at timestamptz not null default now()
);

alter table budget_categories enable row level security;
alter table events enable row level security;
create policy "own couple" on budget_categories for all to authenticated
  using (couple_id = my_couple_id()) with check (couple_id = my_couple_id());
create policy "own couple" on events for all to authenticated
  using (couple_id = my_couple_id()) with check (couple_id = my_couple_id());

-- Les nouvelles tables ne sont plus exposées automatiquement à l'API : grants explicites.
grant select, insert, update, delete on budget_categories, events, expenses, chores to authenticated;
grant select on couples to authenticated;
grant select, update on members to authenticated;

alter publication supabase_realtime add table budget_categories, events, members;
