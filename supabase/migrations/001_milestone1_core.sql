-- Milestone 1 Core Schema & Row Level Security for Fitwise
-- Follows Supabase Postgres Best Practices:
-- 1. RLS enabled on every user-owned table in public schema
-- 2. (select auth.uid()) subquery caching + TO authenticated + explicit USING / WITH CHECK
-- 3. B-tree indexes on every user_id / foreign-key column used in RLS predicates
-- 4. No SECURITY DEFINER in public schema

create extension if not exists pgcrypto;

-- Shared updated_at trigger (SECURITY INVOKER, empty search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  age_years smallint check (age_years is null or (age_years >= 13 and age_years <= 120)),
  sex_for_formula text check (sex_for_formula is null or sex_for_formula in ('male', 'female', 'prefer_not_to_say')),
  height_cm numeric(5, 2) check (height_cm is null or (height_cm >= 90 and height_cm <= 250)),
  current_weight_kg numeric(5, 2) check (current_weight_kg is null or (current_weight_kg >= 25 and current_weight_kg <= 350)),
  goal_weight_kg numeric(5, 2) check (goal_weight_kg is null or (goal_weight_kg >= 30 and goal_weight_kg <= 350)),
  preferred_units text not null default 'metric' check (preferred_units in ('metric', 'imperial')),
  region text not null default 'IN',
  timezone text not null default 'UTC',
  primary_goal text check (primary_goal is null or primary_goal in ('lose_fat', 'build_muscle', 'recomposition', 'general_fitness', 'maintain', 'strength_endurance')),
  goal_pace text check (goal_pace is null or goal_pace in ('gentle', 'moderate', 'steady')),
  activity_level text check (activity_level is null or activity_level in ('mostly_sitting', 'light', 'moderate', 'high', 'very_high')),
  typical_steps integer check (typical_steps is null or (typical_steps >= 0 and typical_steps <= 100000)),
  training_experience text check (training_experience is null or training_experience in ('beginner', 'returning', 'intermediate', 'advanced')),
  training_days_per_week smallint check (training_days_per_week is null or (training_days_per_week >= 0 and training_days_per_week <= 7)),
  session_duration_minutes smallint check (session_duration_minutes is null or (session_duration_minutes >= 10 and session_duration_minutes <= 180)),
  dietary_pattern text check (dietary_pattern is null or dietary_pattern in ('vegetarian', 'vegan', 'eggetarian', 'pescatarian', 'omnivore', 'other')),
  onboarding_completed boolean not null default false,
  onboarding_step smallint not null default 1 check (onboarding_step >= 1 and onboarding_step <= 7),
  safety_flags jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "profiles_delete_own" on public.profiles
  for delete to authenticated
  using ((select auth.uid()) = id);

-- 2. User Preferences (allergens, equipment, routines, privacy)
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  allergens jsonb not null default '[]'::jsonb,
  disliked_foods jsonb not null default '[]'::jsonb,
  cuisine_preferences jsonb not null default '[]'::jsonb,
  cooking_ability text default 'basic' check (cooking_ability in ('no_cooking', 'basic', 'comfortable')),
  budget_tier text default 'moderate' check (budget_tier in ('economical', 'moderate', 'flexible')),
  food_availability text default 'home_cooked' check (food_availability in ('home_cooked', 'hostel', 'office', 'restaurant', 'mixed')),
  meal_count smallint not null default 3 check (meal_count >= 1 and meal_count <= 8),
  equipment jsonb not null default '["bodyweight"]'::jsonb,
  training_days jsonb not null default '[]'::jsonb,
  movement_limitations jsonb not null default '[]'::jsonb,
  sleep_routine jsonb not null default '{}'::jsonb,
  reminder_preferences jsonb not null default '{}'::jsonb,
  privacy_preferences jsonb not null default '{"weight_tracking_enabled": true, "calorie_tracking_enabled": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger user_preferences_set_updated_at
before update on public.user_preferences
for each row execute function public.set_updated_at();

alter table public.user_preferences enable row level security;

create policy "user_preferences_select_own" on public.user_preferences
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "user_preferences_insert_own" on public.user_preferences
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "user_preferences_update_own" on public.user_preferences
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "user_preferences_delete_own" on public.user_preferences
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 3. Targets (reproducible personalised calculation snapshots)
create table if not exists public.targets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  effective_from date not null default current_date,
  bmi numeric(4, 1),
  bmr_kcal integer,
  bmr_range_low integer,
  bmr_range_high integer,
  tdee_kcal integer,
  calorie_target integer not null check (calorie_target >= 1000 and calorie_target <= 6000),
  protein_g integer not null check (protein_g >= 20 and protein_g <= 400),
  carbs_g integer not null check (carbs_g >= 0 and carbs_g <= 900),
  fat_g integer not null check (fat_g >= 15 and fat_g <= 300),
  fibre_g integer not null default 28 check (fibre_g >= 10 and fibre_g <= 100),
  water_ml integer not null default 2200 check (water_ml >= 800 and water_ml <= 6000),
  sleep_minutes integer not null default 450 check (sleep_minutes >= 240 and sleep_minutes <= 720),
  calculation_method text not null,
  calculation_version text not null default '1.0.0',
  assumptions jsonb not null default '[]'::jsonb,
  safety_notices jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  user_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists targets_user_id_active_idx on public.targets (user_id, is_active, created_at desc);

alter table public.targets enable row level security;

create policy "targets_select_own" on public.targets
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "targets_insert_own" on public.targets
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "targets_update_own" on public.targets
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "targets_delete_own" on public.targets
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 4. Body Metrics (weight & waist history)
create table if not exists public.body_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  recorded_at timestamptz not null default now(),
  weight_kg numeric(5, 2) not null check (weight_kg >= 25 and weight_kg <= 350),
  waist_cm numeric(5, 2) check (waist_cm is null or (waist_cm >= 35 and waist_cm <= 250)),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists body_metrics_user_id_recorded_idx on public.body_metrics (user_id, recorded_at desc);

alter table public.body_metrics enable row level security;

create policy "body_metrics_select_own" on public.body_metrics
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "body_metrics_insert_own" on public.body_metrics
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "body_metrics_update_own" on public.body_metrics
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "body_metrics_delete_own" on public.body_metrics
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- 5. Privacy-Safe Audit Events (never store health notes or PII)
create table if not exists public.audit_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_events_user_id_created_idx on public.audit_events (user_id, created_at desc);

alter table public.audit_events enable row level security;

create policy "audit_events_select_own" on public.audit_events
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "audit_events_insert_own" on public.audit_events
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Explicit Data API grants (only authenticated users can interact via RLS; anon has no table access)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.user_preferences to authenticated;
grant select, insert, update, delete on public.targets to authenticated;
grant select, insert, update, delete on public.body_metrics to authenticated;
grant select, insert on public.audit_events to authenticated;
