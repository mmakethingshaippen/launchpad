-- Keep the existing projection, foreign-key embedding, grants and view options.
do $migration$
declare
  definition text := rtrim(pg_get_viewdef('public.public_roles'::regclass, true), E'; \n\r\t');
begin
  if definition ~* 'r\.posted_at *>= *\(now\(\) -' then
    return;
  end if;
  if definition !~* 'FROM (public\.)?roles r\s' or
     definition !~* 'r\.last_verified_at\s*>=\s*\(now\(\)\s*-\s*''7 days''::interval\)$' then
    raise exception 'Unexpected public_roles definition; review before applying the posting window';
  end if;

  execute 'create or replace view public.public_roles with (security_invoker = on) as '
    || definition
    || ' and r.posted_at >= now() - interval ''24 hours'' and r.posted_at <= now()';
end
$migration$;

comment on view public.public_roles is
  'Approved and active listings with a current deadline, verified within seven days and published within the last 24 hours.';

notify pgrst, 'reload schema';
