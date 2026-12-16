-- v6 : couleur par personne, objectifs d'épargne, tâches en alternance. À exécuter dans le SQL Editor de Supabase.

alter table members add column color text check (color ~ '^#[0-9A-Fa-f]{6}$');
-- "update self" (002) already limits updates to one's own row.

alter table chores add column rotate boolean not null default false; -- hebdo : l'assigné change chaque semaine

create table goals (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples(id) on delete cascade,
  name text not null check (length(name) between 1 and 80),
  target_cents int not null check (target_cents > 0),
  due_on date,
  created_at timestamptz not null default now()
);

create table goal_deposits (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples(id) on delete cascade,
  goal_id uuid not null references goals(id) on delete cascade,
  member_id uuid not null references members(user_id) on delete cascade,
  amount_cents int not null check (amount_cents <> 0), -- négatif = retrait
  created_at timestamptz not null default now()
);

alter table goals enable row level security;
alter table goal_deposits enable row level security;
create policy "own couple" on goals for all to authenticated
  using (couple_id = my_couple_id()) with check (couple_id = my_couple_id());
create policy "own couple" on goal_deposits for all to authenticated
  using (couple_id = my_couple_id()) with check (couple_id = my_couple_id());

grant select, insert, update, delete on goals, goal_deposits to authenticated;
alter publication supabase_realtime add table goals, goal_deposits;
