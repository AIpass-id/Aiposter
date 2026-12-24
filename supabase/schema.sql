-- AI Poster database.
-- Run this once in Supabase: SQL Editor > New query > paste > Run.
-- Pictures are not stored here. They stay in each user's browser.

-- 1. Posters and their versions ------------------------------------------

create table public.posters (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) <= 100),
  product text not null,
  type text not null,
  event text not null,
  theme text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.versions (
  id uuid primary key default gen_random_uuid(),
  poster_id uuid not null references public.posters on delete cascade,
  number int not null check (number > 0),
  note text not null,
  choices jsonb not null,
  image_count int not null check (image_count between 1 and 4),
  created_at timestamptz not null default now(),
  unique (poster_id, number)
);

create index posters_user on public.posters (user_id, updated_at desc);

-- 2. Premium ---------------------------------------------------------------

-- One row per user who ever used a key. No row = free.
create table public.premium (
  user_id uuid primary key references auth.users on delete cascade,
  ends_at timestamptz not null
);

-- Nobody can read this table from the app. Only the function below uses it.
create table public.premium_keys (
  key text primary key check (key ~ '^POST-[A-Z0-9]{5}-[A-Z0-9]{5}$'),
  days int not null default 30 check (days > 0),
  used_by uuid references auth.users on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

-- 3. Daily limit ---------------------------------------------------------

-- One row per Generate click, so nobody can spend too much on the AI.
create table public.generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  image_count int not null check (image_count between 1 and 4),
  created_at timestamptz not null default now()
);

create index generations_user on public.generations (user_id, created_at desc);

-- 4. Security: each user can only reach their own rows ----------------------

alter table public.posters enable row level security;
alter table public.versions enable row level security;
alter table public.premium enable row level security;
alter table public.premium_keys enable row level security;
alter table public.generations enable row level security;

revoke all on public.posters, public.versions, public.premium,
  public.premium_keys, public.generations
  from anon, authenticated;
grant select, insert, update, delete on public.posters to authenticated;
grant select, insert on public.versions to authenticated;
grant select on public.premium to authenticated;

create policy "Own posters" on public.posters
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Read own versions" on public.versions
  for select to authenticated
  using (exists (
    select 1 from public.posters p
    where p.id = poster_id and p.user_id = (select auth.uid())
  ));

create policy "Add own versions" on public.versions
  for insert to authenticated
  with check (exists (
    select 1 from public.posters p
    where p.id = poster_id and p.user_id = (select auth.uid())
  ));

create policy "Read own premium" on public.premium
  for select to authenticated
  using (user_id = (select auth.uid()));

-- 5. Use a premium key -----------------------------------------------------

-- Each key works once. Returns the new end date, or null for a wrong key.
create function public.activate_premium_key(entered_key text)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  key_days int;
  new_end timestamptz;
begin
  if me is null then
    raise exception 'Not logged in';
  end if;

  update public.premium_keys
  set used_by = me, used_at = now()
  where key = upper(trim(entered_key)) and used_at is null
  returning days into key_days;

  if key_days is null then
    return null;
  end if;

  -- Time that is left on an older key is kept.
  insert into public.premium as p (user_id, ends_at)
  values (me, now() + make_interval(days => key_days))
  on conflict (user_id) do update
    set ends_at = greatest(p.ends_at, now()) + make_interval(days => key_days)
  returning p.ends_at into new_end;

  return new_end;
end;
$$;

revoke execute on function public.activate_premium_key(text) from public, anon;
grant execute on function public.activate_premium_key(text) to authenticated;

-- 6. Check the daily limit -------------------------------------------------

-- Returns true and counts the posters, or false when it is too many.
-- To change the limits, edit the two numbers and run this function again.
create or replace function public.start_generation(amount int)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  free_limit constant int := 4;      -- posters in 24 hours
  premium_limit constant int := 20;  -- posters in 24 hours
  me uuid := auth.uid();
  my_limit int := free_limit;
  used int;
begin
  if me is null then
    raise exception 'Not logged in';
  end if;

  -- One at a time per user, so two clicks at once can't pass together.
  perform pg_advisory_xact_lock(hashtextextended(me::text, 0));

  if exists (
    select 1 from public.premium p where p.user_id = me and p.ends_at > now()
  ) then
    my_limit := premium_limit;
  end if;

  select coalesce(sum(g.image_count), 0) into used
  from public.generations g
  where g.user_id = me and g.created_at > now() - interval '24 hours';

  if used + amount > my_limit then
    return false;
  end if;

  insert into public.generations (user_id, image_count) values (me, amount);
  return true;
end;
$$;

revoke execute on function public.start_generation(int) from public, anon;
grant execute on function public.start_generation(int) to authenticated;

-- 7. Save a poster ---------------------------------------------------------

-- Adds a version to old_poster, or makes a new poster when that isn't found.
-- It runs with the user's own rights, so the rules of part 4 count here too.
create function public.save_poster(choices jsonb, image_count int, old_poster uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  the_poster uuid;
  the_version uuid;
  next_number int;
  new_name text := coalesce(nullif(choices->>'headline', ''), choices->>'type');
  new_theme text := case
    when choices->>'themeMode' = 'Preset' then choices->>'theme' else 'Custom'
  end;
begin
  update public.posters p
  set name = new_name,
      product = choices->>'product',
      type = choices->>'type',
      event = choices->>'event',
      theme = new_theme,
      updated_at = now()
  where p.id = old_poster
  returning p.id into the_poster;

  if the_poster is null then
    insert into public.posters (name, product, type, event, theme)
    values (
      new_name, choices->>'product', choices->>'type', choices->>'event', new_theme
    )
    returning id into the_poster;
  end if;

  select coalesce(max(v.number), 0) + 1 into next_number
  from public.versions v
  where v.poster_id = the_poster;

  insert into public.versions (poster_id, number, note, choices, image_count)
  values (
    the_poster,
    next_number,
    case when next_number = 1 then 'First posters' else 'Generated again' end,
    choices,
    image_count
  )
  returning id into the_version;

  return jsonb_build_object('posterId', the_poster, 'versionId', the_version);
end;
$$;

revoke execute on function public.save_poster(jsonb, int, uuid) from public, anon;
grant execute on function public.save_poster(jsonb, int, uuid) to authenticated;
