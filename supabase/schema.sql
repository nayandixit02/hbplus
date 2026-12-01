-- ============================================================================
-- HB+ Workspace: Domain-Restricted Auth & RBAC Schema for Supabase (Postgres)
-- ============================================================================

-- 1. Profiles table storing verified @hbplus.fit users and RBAC roles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text,
  avatar_url text,
  role text not null default 'user' check (role in ('admin', 'user')),
  domain text not null,
  last_login_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper function to check whether the current JWT belongs to an Admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Helper function verifying the caller's email belongs strictly to @hbplus.fit
create or replace function public.is_allowed_domain(email_input text)
returns boolean
language sql
immutable
as $$
  select lower(split_part(trim(coalesce(email_input, '')), '@', 2)) = 'hbplus.fit';
$$;

-- 2. Server-side trigger: block any non-@hbplus.fit account at signup/auth level
create or replace function public.enforce_hbplus_domain_on_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text := lower(trim(coalesce(new.email, '')));
  email_domain text := split_part(normalized_email, '@', 2);
  assigned_role text := 'user';
begin
  if email_domain <> 'hbplus.fit' then
    raise exception 'Access restricted. Please login using your official domain email.';
  end if;

  if normalized_email in ('admin@hbplus.fit') then
    assigned_role := 'admin';
  end if;

  insert into public.profiles (id, email, full_name, avatar_url, role, domain, last_login_at)
  values (
    new.id,
    normalized_email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'),
    assigned_role,
    email_domain,
    now()
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name),
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
        last_login_at = now();

  return new;
end;
$$;

drop trigger if exists trg_enforce_hbplus_domain on auth.users;
create trigger trg_enforce_hbplus_domain
  after insert on auth.users
  for each row
  execute function public.enforce_hbplus_domain_on_signup();

-- 3. Row Level Security Policies
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (
    public.is_allowed_domain(email)
    and (auth.uid() = id or public.is_admin())
  );

drop policy if exists "Users can update own non-role fields" on public.profiles;
create policy "Users can update own non-role fields"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id and public.is_allowed_domain(email))
  with check (
    auth.uid() = id
    and public.is_allowed_domain(email)
    and role = (select p.role from public.profiles p where p.id = auth.uid())
  );

drop policy if exists "Admins can update any member role" on public.profiles;
create policy "Admins can update any member role"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin() and public.is_allowed_domain(email));

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (
    auth.uid() = id
    and public.is_allowed_domain(email)
    and role = 'user'
  );
