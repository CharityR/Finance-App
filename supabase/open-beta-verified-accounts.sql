create or replace function kovault_private.is_verified_beta_user()
returns boolean language sql stable security definer set search_path = ''
as $$ select auth.uid() is not null and exists(select 1 from auth.users u where u.id=auth.uid() and u.email is not null and u.email_confirmed_at is not null) $$;
revoke all on function kovault_private.is_verified_beta_user() from public, anon;
grant usage on schema kovault_private to authenticated;
grant execute on function kovault_private.is_verified_beta_user() to authenticated;
alter policy beta_state_own on public.kovault_beta_state
 using (user_id=(select auth.uid()) and (select kovault_private.is_verified_beta_user()))
 with check (user_id=(select auth.uid()) and (select kovault_private.is_verified_beta_user()));