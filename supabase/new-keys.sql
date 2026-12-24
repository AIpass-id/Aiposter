-- Makes 5 new premium keys of 30 days each and shows them.
-- Run it in the Supabase SQL Editor. Change the numbers as you need.
insert into public.premium_keys (key, days)
select
  'POST-' || upper(substr(code, 1, 5)) || '-' || upper(substr(code, 25, 5)),
  30
from (
  select replace(gen_random_uuid()::text, '-', '') as code
  from generate_series(1, 5)
) as codes
returning key, days;
