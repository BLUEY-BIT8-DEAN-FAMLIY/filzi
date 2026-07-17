-- ============================================================
-- FILZI — הקמת מסד הנתונים ב-Supabase
-- הרץ את הקובץ הזה ב: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- ---------- 1. טבלת פרופילים (כל המשתמשים נשמרים כאן) ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles: read own" on public.profiles;
create policy "profiles: read own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update using (auth.uid() = id);

-- יצירת פרופיל אוטומטית לכל משתמש חדש (כולל התחברות עם Google)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(excluded.full_name, public.profiles.full_name),
        avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- 2. טבלאות העברת קבצים (בסגנון WeTransfer) ----------
create table if not exists public.transfers (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users(id) on delete cascade,
  title text,
  token uuid not null unique default gen_random_uuid(),
  expires_at timestamptz not null,
  download_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.transfer_files (
  id uuid primary key default gen_random_uuid(),
  transfer_id uuid not null references public.transfers(id) on delete cascade,
  name text not null,
  size bigint not null default 0,
  path text not null
);

alter table public.transfers enable row level security;
alter table public.transfer_files enable row level security;

drop policy if exists "transfers: owner all" on public.transfers;
create policy "transfers: owner all" on public.transfers
  for all using (auth.uid() = owner) with check (auth.uid() = owner);

drop policy if exists "transfer_files: owner all" on public.transfer_files;
create policy "transfer_files: owner all" on public.transfer_files
  for all using (
    exists (
      select 1 from public.transfers t
      where t.id = transfer_id and t.owner = auth.uid()
    )
  ) with check (
    exists (
      select 1 from public.transfers t
      where t.id = transfer_id and t.owner = auth.uid()
    )
  );

-- ---------- 3. גישה ציבורית לקישורי שיתוף (לפי טוקן בלבד) ----------
create or replace function public.get_transfer_by_token(p_token uuid)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'title', t.title,
    'created_at', t.created_at,
    'expires_at', t.expires_at,
    'files', coalesce(
      (
        select json_agg(json_build_object('name', f.name, 'size', f.size, 'path', f.path))
        from public.transfer_files f
        where f.transfer_id = t.id
      ),
      '[]'::json
    )
  )
  from public.transfers t
  where t.token = p_token
    and t.expires_at > now();
$$;

create or replace function public.increment_download(p_token uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update public.transfers
  set download_count = download_count + 1
  where token = p_token
    and expires_at > now();
$$;

grant execute on function public.get_transfer_by_token(uuid) to anon, authenticated;
grant execute on function public.increment_download(uuid) to anon, authenticated;

-- ---------- 4. Buckets לאחסון ----------
-- drive: פרטי — הקבצים האישיים של כל משתמש
-- transfers: ציבורי — קבצים משותפים בקישור (הנתיב מכיל UUID אקראי ולכן לא ניתן לניחוש)
insert into storage.buckets (id, name, public)
values ('drive', 'drive', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('transfers', 'transfers', true)
on conflict (id) do nothing;

-- ---------- 5. הרשאות אחסון: כל משתמש רואה רק את התיקייה שלו ----------
drop policy if exists "drive: owner select" on storage.objects;
create policy "drive: owner select" on storage.objects
  for select to authenticated
  using (bucket_id = 'drive' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "drive: owner insert" on storage.objects;
create policy "drive: owner insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'drive' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "drive: owner update" on storage.objects;
create policy "drive: owner update" on storage.objects
  for update to authenticated
  using (bucket_id = 'drive' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "drive: owner delete" on storage.objects;
create policy "drive: owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'drive' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "transfers: owner insert" on storage.objects;
create policy "transfers: owner insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'transfers' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "transfers: owner select" on storage.objects;
create policy "transfers: owner select" on storage.objects
  for select to authenticated
  using (bucket_id = 'transfers' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "transfers: owner delete" on storage.objects;
create policy "transfers: owner delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'transfers' and (storage.foldername(name))[1] = auth.uid()::text);

-- סיום! עכשיו הפעל את ספק Google ב: Authentication → Providers → Google
