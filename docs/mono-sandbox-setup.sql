-- Apply to the sandbox Supabase project before enabling the integration.
begin;
create table public.kovault_mono_sandbox_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ref uuid not null unique,
  expires_at timestamptz not null,
  mono_account_id text unique,
  linked_at timestamptz,
  check ((mono_account_id is null) = (linked_at is null))
);
alter table public.kovault_mono_sandbox_links enable row level security;
revoke all on public.kovault_mono_sandbox_links from public, anon, authenticated;
grant select, insert, update, delete on public.kovault_mono_sandbox_links to service_role;
commit;
