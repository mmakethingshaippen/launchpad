alter table public.roles add column if not exists posted_at timestamptz;

comment on column public.roles.posted_at is
  'Source-supplied publication timestamp. NULL when unknown. Never based on import or verification time.';

create index if not exists idx_roles_public_posted_at
  on public.roles (posted_at)
  where moderation_status = 'Approved' and listing_status = 'Active';

notify pgrst, 'reload schema';
