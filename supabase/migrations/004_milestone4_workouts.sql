-- Milestone 4 Adaptive Workout Plans, Session Logs & Observability

create table if not exists public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  programme_version text not null default '1.0.0',
  schedule_data jsonb not null,
  created_at timestamptz not null default now(),
  user_approved_at timestamptz
);

create index if not exists workout_plans_user_created_idx on public.workout_plans (user_id, created_at desc);

alter table public.workout_plans enable row level security;

create policy "workout_plans_select_own" on public.workout_plans
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "workout_plans_insert_own" on public.workout_plans
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "workout_plans_update_own" on public.workout_plans
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "workout_plans_delete_own" on public.workout_plans
  for delete to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.workout_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workout_date date not null default current_date,
  session_title text not null,
  exercises_data jsonb not null,
  duration_minutes integer not null default 30 check (duration_minutes >= 1 and duration_minutes <= 300),
  effort_rating smallint check (effort_rating is null or (effort_rating >= 1 and effort_rating <= 10)),
  soreness_notes text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists workout_logs_user_date_idx on public.workout_logs (user_id, workout_date desc, created_at desc);

alter table public.workout_logs enable row level security;

create policy "workout_logs_select_own" on public.workout_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "workout_logs_insert_own" on public.workout_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "workout_logs_update_own" on public.workout_logs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "workout_logs_delete_own" on public.workout_logs
  for delete to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.workout_recommendations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  recommendation_date date not null default current_date,
  programme_version text not null default '1.0.0',
  recommendation_type text not null,
  selected_exercise_ids jsonb not null default '[]'::jsonb,
  rule_ids jsonb not null default '[]'::jsonb,
  explanation_summary text not null,
  user_action text not null default 'pending' check (user_action in ('pending', 'accepted', 'edited', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists workout_recs_user_date_idx on public.workout_recommendations (user_id, recommendation_date desc);

alter table public.workout_recommendations enable row level security;

create policy "workout_recommendations_select_own" on public.workout_recommendations
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "workout_recommendations_insert_own" on public.workout_recommendations
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "workout_recommendations_update_own" on public.workout_recommendations
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.workout_plans to authenticated;
grant select, insert, update, delete on public.workout_logs to authenticated;
grant select, insert, update on public.workout_recommendations to authenticated;
