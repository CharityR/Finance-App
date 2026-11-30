-- Additive, independent closed-beta records. Existing Finance-App tables stay intact.
create table public.kovault_beta_invites (
  email text primary key check (email=lower(email) and length(email)<=254)
);
create table public.kovault_beta_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=2000000),
  revision integer not null default 1 check (revision>0)
);
alter table public.kovault_beta_invites enable row level security;
alter table public.kovault_beta_state enable row level security;
revoke all on public.kovault_beta_invites from anon,authenticated;
revoke all on public.kovault_beta_state from anon,authenticated;
grant select on public.kovault_beta_invites to authenticated;
grant select,insert,update on public.kovault_beta_state to authenticated;
create policy beta_invite_own on public.kovault_beta_invites for select to authenticated
 using (email=lower((select auth.jwt())->>'email'));
create policy beta_state_own on public.kovault_beta_state for all to authenticated
 using (user_id=(select auth.uid()) and exists(select 1 from public.kovault_beta_invites where email=lower((select auth.jwt())->>'email')))
 with check (user_id=(select auth.uid()) and exists(select 1 from public.kovault_beta_invites where email=lower((select auth.jwt())->>'email')));
