-- Remove only the publication-time predicates added by 0011.
-- Preserve the public view's columns, grants and underlying eligibility rules.
do $migration$
declare
  definition text := rtrim(pg_get_viewdef('public.public_roles'::regclass, true), E'; \n\r\t');
  restored text;
begin
  restored := regexp_replace(definition,
    ' AND r\.posted_at >= \(now\(\) - ''(24:00:00|24 hours)''::interval\) AND r\.posted_at <= now\(\)$', '', 'i');

  if restored !~* 'r\.last_verified_at >= \(now\(\) - ''7 days''::interval\)$'
     or restored ~* '\mr\.posted_at\M' then
    raise exception 'Unexpected public_roles definition; review before restoring verification visibility';
  end if;

  if restored <> definition then
    execute 'create or replace view public.public_roles with (security_invoker = on) as ' || restored;
  end if;
end
$migration$;

comment on view public.public_roles is
  'Approved and active listings with a current deadline, successfully verified within the last seven days.';

notify pgrst, 'reload schema';
