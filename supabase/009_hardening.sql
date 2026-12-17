-- Durcissement avant publication. À exécuter dans le SQL Editor de Supabase (après 008).

-- 1. Code d'invitation : 8 caractères sans ambiguïté (32^8 ≈ 1 100 milliards), valable 48 h, essais limités.
create or replace function new_invite_code() returns text
language sql volatile set search_path = public, extensions as $$
  -- 256 est un multiple de 32 : chaque caractère est uniformément tiré.
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 32, 1), '')
  from (select gen_random_bytes(8) as b) r, generate_series(0, 7) i
$$;

alter table couples
  alter column invite_code set default new_invite_code(),
  add column invite_expires_at timestamptz not null default now() + interval '48 hours';
-- Les anciens codes (6 caractères, sans expiration) sont remplacés.
update couples set invite_code = new_invite_code(), invite_expires_at = now() + interval '48 hours';

create table join_attempts (
  user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create index on join_attempts (user_id, created_at);
alter table join_attempts enable row level security; -- aucune policy : lisible seulement par les fonctions ci-dessous

-- Renvoie null si c'est bon, sinon la raison : 'already', 'too_many', 'invalid', 'expired', 'full'.
-- Pas d'exception sur un mauvais code : elle annulerait l'enregistrement de l'essai.
drop function if exists join_couple(text, text);
create function join_couple(code text, member_name text) returns text
language plpgsql security definer set search_path = public as $$
declare c couples; n int;
begin
  if auth.uid() is null then return 'invalid'; end if;
  if my_couple_id() is not null then return 'already'; end if;
  if (select count(*) from join_attempts where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 10 then
    return 'too_many';
  end if;
  select * into c from couples where invite_code = upper(trim(code));
  if c.id is null then
    insert into join_attempts (user_id) values (auth.uid());
    return 'invalid';
  end if;
  select count(*) into n from members where couple_id = c.id;
  if n >= 2 then return 'full'; end if;
  if c.invite_expires_at < now() then return 'expired'; end if;
  insert into members (user_id, couple_id, name) values (auth.uid(), c.id, left(trim(member_name), 40));
  return null;
end $$;

-- Nouveau code pour mon couple (quand l'ancien a expiré).
create function refresh_invite() returns text
language plpgsql security definer set search_path = public as $$
declare code text;
begin
  if my_couple_id() is null then raise exception 'Pas de couple'; end if;
  update couples set invite_code = new_invite_code(), invite_expires_at = now() + interval '48 hours'
  where id = my_couple_id() returning invite_code into code;
  return code;
end $$;

-- 2. Suppression d'un compte : les dépenses, récurrences et versements de la personne restent pour le partenaire
--    (payeur = null, affiché « ancien membre ») au lieu d'être effacés en cascade.
alter table expenses alter column paid_by drop not null,
  drop constraint expenses_paid_by_fkey,
  add constraint expenses_paid_by_fkey foreign key (paid_by) references members(user_id) on delete set null;
alter table recurring alter column paid_by drop not null,
  drop constraint recurring_paid_by_fkey,
  add constraint recurring_paid_by_fkey foreign key (paid_by) references members(user_id) on delete set null;
alter table goal_deposits alter column member_id drop not null,
  drop constraint goal_deposits_member_id_fkey,
  add constraint goal_deposits_member_id_fkey foreign key (member_id) references members(user_id) on delete set null;

-- 3. Alertes de sécurité Supabase.
alter function track_price() set search_path = public;
revoke execute on function create_couple(text), join_couple(text, text), refresh_invite(), my_couple_id(), new_invite_code() from public, anon;
grant execute on function create_couple(text), join_couple(text, text), refresh_invite(), my_couple_id() to authenticated;
-- Évaluer auth.uid() une seule fois par requête (alerte de performance).
alter policy "update self" on members
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and couple_id = my_couple_id());
-- Coffre : seulement des PDF et des images.
update storage.buckets set allowed_mime_types = array['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/webp']
where id = 'documents';
