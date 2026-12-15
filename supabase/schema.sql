-- Run once in Supabase > SQL Editor.

create table couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique not null default upper(substr(md5(random()::text), 1, 6)),
  created_at timestamptz not null default now()
);

create table members (
  user_id uuid primary key references auth.users on delete cascade,
  couple_id uuid not null references couples on delete cascade,
  name text not null
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  paid_by uuid not null references members(user_id) on delete cascade,
  amount_cents int not null check (amount_cents > 0),
  category text not null,
  note text,
  spent_on date not null default current_date,
  created_at timestamptz not null default now()
);

create table chores (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references couples on delete cascade,
  title text not null,
  assigned_to uuid references members(user_id) on delete set null,
  done boolean not null default false,
  created_at timestamptz not null default now()
);

-- security definer: reads members without going through members' own RLS (avoids recursion)
create function my_couple_id() returns uuid
language sql stable security definer set search_path = public
as $$ select couple_id from members where user_id = auth.uid() $$;

alter table couples enable row level security;
alter table members enable row level security;
alter table expenses enable row level security;
alter table chores enable row level security;

create policy "own couple" on couples for select using (id = my_couple_id());
create policy "own couple" on members for select using (couple_id = my_couple_id());
create policy "own couple" on expenses for all
  using (couple_id = my_couple_id()) with check (couple_id = my_couple_id());
create policy "own couple" on chores for all
  using (couple_id = my_couple_id()) with check (couple_id = my_couple_id());

-- Couple creation/joining goes through these functions only (no direct insert on couples/members).
create function create_couple(member_name text) returns text
language plpgsql security definer set search_path = public
as $$
declare c couples;
begin
  if my_couple_id() is not null then raise exception 'Déjà dans un couple'; end if;
  insert into couples default values returning * into c;
  insert into members (user_id, couple_id, name) values (auth.uid(), c.id, member_name);
  return c.invite_code;
end $$;

create function join_couple(code text, member_name text) returns void
language plpgsql security definer set search_path = public
as $$
declare cid uuid;
begin
  if my_couple_id() is not null then raise exception 'Déjà dans un couple'; end if;
  select id into cid from couples where invite_code = upper(trim(code));
  if cid is null then raise exception 'Code invalide'; end if;
  if (select count(*) from members where couple_id = cid) >= 2 then raise exception 'Couple complet'; end if;
  insert into members (user_id, couple_id, name) values (auth.uid(), cid, member_name);
end $$;

alter publication supabase_realtime add table expenses, chores;
