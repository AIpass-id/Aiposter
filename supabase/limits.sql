-- Limits for free accounts. Run this after schema.sql:
-- SQL Editor > New query > paste > Run. You can run it again after a change.

-- device:  a random id from a cookie, for one browser.
-- network: a scrambled internet address (IP).
-- free:    made without premium. Only these count for the limit.
-- done:    the poster was really made. A failed try doesn't use it up.
alter table public.generations
  add column if not exists device uuid,
  add column if not exists network text,
  add column if not exists free boolean not null default true,
  add column if not exists done boolean not null default false;
create index if not exists generations_device
  on public.generations (device, created_at desc);
create index if not exists generations_network
  on public.generations (network, created_at desc);

-- Older versions.
drop function if exists public.start_generation(int);
drop function if exists public.start_generation(int, uuid);

-- 1. Before making posters -------------------------------------------------

-- Premium has no limit. Free is 1 poster, ever, for an account and for all
-- accounts in the same browser. Many people can share one internet address, so
-- that only counts for 24 hours.
-- Returns 'ok', 'used' (no free poster left), 'wait' (one is being made now) or
-- 'tries' (too many failed tries today).
create or replace function public.start_generation(
  amount int,
  from_device uuid,
  from_network text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  max_tries constant int := 3;  -- failed tries in 24 hours, because they cost too
  me uuid := auth.uid();
  is_free boolean;
  made boolean;
  busy boolean;
  tries int;
begin
  if me is null then
    raise exception 'Not logged in';
  end if;

  is_free := not exists (
    select 1 from public.premium p where p.user_id = me and p.ends_at > now()
  );

  if is_free then
    if amount > 1 then
      return 'used';
    end if;

    -- One at a time, so two clicks at once can't pass together.
    perform pg_advisory_xact_lock(hashtextextended(me::text, 0));
    if from_device is not null then
      perform pg_advisory_xact_lock(hashtextextended(from_device::text, 1));
    end if;
    if from_network is not null then
      perform pg_advisory_xact_lock(hashtextextended(from_network, 2));
    end if;

    select
      coalesce(bool_or(g.done), false),
      coalesce(bool_or(not g.done and g.created_at > now() - interval '6 minutes'), false),
      count(*) filter (where not g.done and g.created_at > now() - interval '24 hours')
    into made, busy, tries
    from public.generations g
    where g.free and (
      g.user_id = me
      or g.device = from_device
      or (g.network = from_network and g.created_at > now() - interval '24 hours')
    );

    if made then
      return 'used';
    elsif busy then
      return 'wait';
    elsif tries >= max_tries then
      return 'tries';
    end if;
  end if;

  insert into public.generations (user_id, image_count, device, network, free)
  values (me, amount, from_device, from_network, is_free);
  return 'ok';
end;
$$;

revoke execute on function public.start_generation(int, uuid, text) from public, anon;
grant execute on function public.start_generation(int, uuid, text) to authenticated;

-- 2. After the posters are made ---------------------------------------------

create or replace function public.finish_generation()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.generations
  set done = true
  where user_id = auth.uid() and not done
    and created_at > now() - interval '6 minutes';
$$;

revoke execute on function public.finish_generation() from public, anon;
grant execute on function public.finish_generation() to authenticated;

-- 3. Before making an account -------------------------------------------------

-- At most 3 accounts for one browser, and 3 a day for one internet address.
-- The register form saves both with the account.
create or replace function public.can_register(from_device uuid, from_network text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from auth.users u
      where u.raw_user_meta_data->>'device' = from_device::text) < 3
    and
    (select count(*) from auth.users u
      where u.raw_user_meta_data->>'network' = from_network
        and u.created_at > now() - interval '24 hours') < 3;
$$;

revoke execute on function public.can_register(uuid, text) from public;
grant execute on function public.can_register(uuid, text) to anon, authenticated;
