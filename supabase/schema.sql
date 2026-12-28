create table public.wa_workspaces (
 owner uuid primary key references auth.users(id) on delete cascade,
 records jsonb not null default '[]' check(jsonb_typeof(records)='array'),
 revision integer not null default 0
);
alter table public.wa_workspaces enable row level security;
revoke all on public.wa_workspaces from anon, authenticated;
grant select,insert,update on public.wa_workspaces to authenticated;
create policy own_workspace on public.wa_workspaces for all to authenticated
 using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
