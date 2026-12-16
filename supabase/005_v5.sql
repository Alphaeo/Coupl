-- v5 : partage personnalisable, « on est quittes », dépenses récurrentes. À exécuter dans le SQL Editor de Supabase.

-- Partage : 'equal' (50/50), 'income' (au prorata des salaires) ou 'custom' (split_pct % pour split_owner, le reste pour l'autre).
alter table couples
  add column split_mode text not null default 'equal' check (split_mode in ('equal', 'income', 'custom')),
  add column split_pct int not null default 50 check (split_pct between 0 and 100),
  add column split_owner uuid references members(user_id) on delete set null,
  add column settled_at timestamptz; -- le solde ne compte que les dépenses créées après

create policy "update own couple" on couples for update to authenticated
  using (id = my_couple_id()) with check (id = my_couple_id());
grant update (split_mode, split_pct, split_owner, settled_at) on couples to authenticated;

-- Dépenses récurrentes, créées chaque nuit par pg_cron.
create table recurring (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples(id) on delete cascade,
  label text not null check (length(label) between 1 and 100),
  amount_cents int not null check (amount_cents > 0),
  category_id uuid references budget_categories(id) on delete set null,
  paid_by uuid not null references members(user_id) on delete cascade,
  day smallint not null check (day between 1 and 31), -- ramené au dernier jour pour les mois courts
  last_on date, -- dernière création ; null = jamais
  created_at timestamptz not null default now()
);

alter table recurring enable row level security;
create policy "own couple" on recurring for all to authenticated
  using (couple_id = my_couple_id()) with check (couple_id = my_couple_id());
grant select, insert, update, delete on recurring to authenticated;

alter publication supabase_realtime add table couples, recurring;

-- Crée les dépenses dues ce mois-ci (une seule fois par mois et par récurrence : l'update les marque d'abord).
create or replace function apply_recurring() returns void
language sql security definer set search_path = public as $$
  with month as (
    select date_trunc('month', current_date)::date as first,
           extract(day from date_trunc('month', current_date) + interval '1 month - 1 day')::int as last_day
  ), due as (
    update recurring r set last_on = current_date
    from month
    where least(r.day, month.last_day) <= extract(day from current_date)
      and (r.last_on is null or r.last_on < month.first)
    returning r.couple_id, r.paid_by, r.amount_cents, r.category_id, r.label,
              month.first + least(r.day, month.last_day) - 1 as spent_on
  )
  insert into expenses (couple_id, paid_by, amount_cents, category_id, note, spent_on)
  select couple_id, paid_by, amount_cents, category_id, label, spent_on from due;
$$;
-- Appelée uniquement par pg_cron, jamais depuis l'app.
revoke execute on function apply_recurring() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('apply-recurring', '5 0 * * *', 'select public.apply_recurring()');
select apply_recurring();
