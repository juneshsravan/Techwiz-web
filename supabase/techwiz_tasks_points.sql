-- TechWiz task management and points ledger
-- Run once in Supabase SQL Editor after taking a database backup.
create table if not exists public.club_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  description text,
  domain_id uuid not null references public.domains(id) on delete restrict,
  assigned_to uuid not null references public.profiles(id) on delete cascade,
  assigned_by uuid not null references public.profiles(id) on delete restrict,
  due_date date,
  points integer not null default 0 check (points between 0 and 10000),
  status text not null default 'pending' check (status in ('pending','submitted','approved','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists public.club_points (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  domain_id uuid not null references public.domains(id) on delete restrict,
  task_id uuid not null unique references public.club_tasks(id) on delete restrict,
  points integer not null check (points >= 0),
  reason text not null,
  awarded_by uuid not null references public.profiles(id) on delete restrict,
  created_at timestamptz not null default now()
);
create index if not exists club_tasks_domain_idx on public.club_tasks(domain_id);
create index if not exists club_tasks_assigned_idx on public.club_tasks(assigned_to);
create index if not exists club_points_user_idx on public.club_points(user_id);

alter table public.club_tasks enable row level security;
alter table public.club_points enable row level security;

-- Users may read tasks/points in their domain; admins can read all.
drop policy if exists "club_tasks_read" on public.club_tasks;
create policy "club_tasks_read" on public.club_tasks for select to authenticated
using (
  exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
  or assigned_to=auth.uid()
  or exists(select 1 from public.domains d where d.id=domain_id and d.lead_id=auth.uid())
);
-- Admins and assigned domain leads can create tasks for approved members in their domain.
drop policy if exists "club_tasks_insert" on public.club_tasks;
create policy "club_tasks_insert" on public.club_tasks for insert to authenticated
with check (
  assigned_by=auth.uid()
  and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
  or (
    assigned_by=auth.uid()
    and exists(select 1 from public.domains d where d.id=domain_id and d.lead_id=auth.uid() and d.is_active)
  )
);
-- Assigned members can submit; administrators can approve or return submissions.
drop policy if exists "club_tasks_update" on public.club_tasks;
create policy "club_tasks_update" on public.club_tasks for update to authenticated
using (
  exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
  or assigned_to=auth.uid()
)
with check (
  exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
  or (assigned_to=auth.uid() and status='submitted')
);
drop policy if exists "club_points_read" on public.club_points;
create policy "club_points_read" on public.club_points for select to authenticated
using (
  user_id=auth.uid()
  or exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
  or exists(select 1 from public.domains d where d.id=domain_id and d.lead_id=auth.uid())
);
-- Only administrators can award points. Unique task_id prevents duplicate awards.
drop policy if exists "club_points_admin_insert" on public.club_points;
create policy "club_points_admin_insert" on public.club_points for insert to authenticated
with check (
  awarded_by=auth.uid()
  and exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')
);
