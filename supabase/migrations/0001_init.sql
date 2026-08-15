-- Karols Hostel Mbarara — Electricity Payments
-- Initial schema: tables, row-level security, storage buckets.
-- Run this in the Supabase SQL Editor (or via `supabase db push`).

---------------------------------------------------------------
-- 1. Tables
---------------------------------------------------------------

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  turn_order int not null default 0,
  status text not null default 'waiting' check (status in ('active', 'waiting', 'done')),
  start_date date,
  due_date date, -- set to start_date + 21 days when the group is activated
  amount_expected_per_member numeric not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  group_id uuid not null references public.groups (id) on delete cascade,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members (id) on delete cascade,
  group_id uuid not null references public.groups (id) on delete cascade, -- denormalized for easy CSV export
  amount numeric not null,
  date_paid date not null,
  proof_photo_url text,
  recorded_by text not null,
  recorded_at timestamptz not null default now()
);

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  name text, -- optional; null = anonymous
  message text not null,
  photo_url text,
  created_at timestamptz not null default now()
);

create index if not exists members_group_id_idx on public.members (group_id);
create index if not exists payments_member_id_idx on public.payments (member_id);
create index if not exists payments_group_id_idx on public.payments (group_id);

---------------------------------------------------------------
-- 2. Row Level Security
--    Public (anon key) can READ everything and can only INSERT
--    complaints. All admin writes go through the admin-write
--    Edge Function, which uses the service role key (bypasses RLS).
---------------------------------------------------------------

alter table public.groups enable row level security;
alter table public.members enable row level security;
alter table public.payments enable row level security;
alter table public.complaints enable row level security;

drop policy if exists "public read groups" on public.groups;
create policy "public read groups" on public.groups
  for select to anon using (true);

drop policy if exists "public read members" on public.members;
create policy "public read members" on public.members
  for select to anon using (true);

drop policy if exists "public read payments" on public.payments;
create policy "public read payments" on public.payments
  for select to anon using (true);

drop policy if exists "public read complaints" on public.complaints;
create policy "public read complaints" on public.complaints
  for select to anon using (true);

drop policy if exists "public insert complaints" on public.complaints;
create policy "public insert complaints" on public.complaints
  for insert to anon with check (true);

-- NOTE: no insert/update/delete policies for anon on groups, members or
-- payments. Those writes are only possible via the admin-write Edge Function.

---------------------------------------------------------------
-- 3. Storage buckets for proof-of-payment and complaint photos
---------------------------------------------------------------

insert into storage.buckets (id, name, public)
values
  ('proofs', 'proofs', true),
  ('complaint-photos', 'complaint-photos', true)
on conflict (id) do nothing;

drop policy if exists "public read payment photos" on storage.objects;
create policy "public read payment photos" on storage.objects
  for select to anon
  using (bucket_id in ('proofs', 'complaint-photos'));

drop policy if exists "public upload payment photos" on storage.objects;
create policy "public upload payment photos" on storage.objects
  for insert to anon
  with check (bucket_id in ('proofs', 'complaint-photos'));

-- No update/delete policies for anon: photos cannot be overwritten or
-- removed with the anon key.

---------------------------------------------------------------
-- 4. Seed the 3 rotating groups (only if the table is empty)
---------------------------------------------------------------

insert into public.groups (name, turn_order, amount_expected_per_member)
select 'Group A', 1, 0
where not exists (select 1 from public.groups);

insert into public.groups (name, turn_order, amount_expected_per_member)
select 'Group B', 2, 0
where not exists (select 1 from public.groups where turn_order = 2);

insert into public.groups (name, turn_order, amount_expected_per_member)
select 'Group C', 3, 0
where not exists (select 1 from public.groups where turn_order = 3);
