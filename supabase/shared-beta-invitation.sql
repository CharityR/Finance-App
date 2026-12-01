create schema if not exists kovault_private;
revoke all on schema kovault_private from public, anon;
grant usage on schema kovault_private to authenticated;
create or replace function kovault_private.redeem_beta_invitation(invitation text)
returns boolean language plpgsql security definer set search_path = '' as $$
declare account_email text;
begin
 if auth.uid() is null or invitation is null or length(invitation) <> 72 or
 pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(invitation,'UTF8')),'hex') <> '5f93ab0485b25462e2d1b4d2aab54dfd4ad6768e92f5e4146812991e2ae2c772' then return false; end if;
 select lower(u.email) into account_email from auth.users u where u.id=auth.uid() and u.email_confirmed_at is not null and u.email is not null;
 if account_email is null then return false; end if;
 insert into public.kovault_beta_invites(email) values(account_email) on conflict (email) do nothing;
 return true;
end; $$;
revoke all on function kovault_private.redeem_beta_invitation(text) from public,anon;
grant execute on function kovault_private.redeem_beta_invitation(text) to authenticated;
create or replace function public.kovault_redeem_beta_invitation(invitation text)
returns boolean language sql security invoker set search_path='' as $$ select kovault_private.redeem_beta_invitation(invitation); $$;
revoke all on function public.kovault_redeem_beta_invitation(text) from public,anon;
grant execute on function public.kovault_redeem_beta_invitation(text) to authenticated;