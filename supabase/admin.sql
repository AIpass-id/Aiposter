-- Admin panel. Run this after schema.sql: SQL Editor > New query > paste > Run.
-- You can run it again after a change.

-- The only account that can use the panel. Everything below asks this function,
-- so the app itself can't let anyone else in.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid())
      and lower(u.email) = 'akpj148@gmail.com'
      and u.email_confirmed_at is not null
  );
$$;

-- All users and keys, newest first.
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'users', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x."joinedAt" desc), '[]')
      from (
        select
          u.id,
          u.email,
          u.created_at as "joinedAt",
          p.ends_at as "endsAt",
          (
            select coalesce(sum(g.image_count), 0) from public.generations g
            where g.user_id = u.id
          ) as total,
          (
            select coalesce(sum(g.image_count), 0) from public.generations g
            where g.user_id = u.id and g.created_at > now() - interval '24 hours'
          ) as today
        from auth.users u
        left join public.premium p on p.user_id = u.id
        order by u.created_at desc
        limit 500
      ) x
    ),
    'keys', (
      select coalesce(jsonb_agg(to_jsonb(x) order by x."createdAt" desc, x.key), '[]')
      from (
        select
          k.key,
          k.days,
          k.created_at as "createdAt",
          k.used_at as "usedAt",
          u.email as "usedBy"
        from public.premium_keys k
        left join auth.users u on u.id = k.used_by
        order by k.created_at desc
        limit 500
      ) x
    )
  );
end;
$$;

create or replace function public.admin_make_keys(amount int, key_days int)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  if amount is null or amount not between 1 and 20
    or key_days is null or key_days not between 1 and 365 then
    raise exception 'Wrong numbers';
  end if;

  insert into public.premium_keys (key, days)
  select
    'POST-' || upper(substr(code, 1, 5)) || '-' || upper(substr(code, 25, 5)),
    key_days
  from (
    select replace(gen_random_uuid()::text, '-', '') as code
    from generate_series(1, amount)
  ) as codes;
end;
$$;

-- Only keys that nobody used. Returns false when there was nothing to delete.
create or replace function public.admin_delete_key(old_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Not allowed' using errcode = '42501';
  end if;
  delete from public.premium_keys k where k.key = old_key and k.used_at is null;
  return found;
end;
$$;

revoke execute on function
  public.is_admin(),
  public.admin_overview(),
  public.admin_make_keys(int, int),
  public.admin_delete_key(text)
  from public, anon;
grant execute on function
  public.is_admin(),
  public.admin_overview(),
  public.admin_make_keys(int, int),
  public.admin_delete_key(text)
  to authenticated;
