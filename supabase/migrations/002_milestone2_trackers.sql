-- Milestone 2 Trackers Schema & Row Level Security
-- Water, Sleep, Wellness Check-ins, Habits, and Daily Fiber/Movement Quick Logs

-- 1. Water Logs
create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_at timestamptz not null default now(),
  amount_ml integer not null check (amount_ml > 0 and amount_ml <= 3000),
  beverage_type text not null default 'water' check (beverage_type in ('water', 'tea', 'coffee', 'milk', 'electrolyte', 'other')),
  created_at timestamptz not null default now()
);

create index if not exists water_logs_user_id_logged_idx on public.water_logs (user_id, logged_at desc);

alter table public.water_logs enable row level security;

create policy "water_logs_select_own" on public.water_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "water_logs_insert_own" on public.water_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "water_logs_update_own" on public.water_logs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "water_logs_delete_own" on public.water_logs
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 2. Sleep Logs
create table if not exists public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  sleep_start timestamptz not null,
  wake_time timestamptz not null,
  duration_minutes integer not null check (duration_minutes >= 15 and duration_minutes <= 1200),
  awakenings smallint not null default 0 check (awakenings >= 0 and awakenings <= 30),
  quality_rating smallint not null check (quality_rating >= 1 and quality_rating <= 5),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists sleep_logs_user_id_wake_idx on public.sleep_logs (user_id, wake_time desc);

alter table public.sleep_logs enable row level security;

create policy "sleep_logs_select_own" on public.sleep_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "sleep_logs_insert_own" on public.sleep_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "sleep_logs_update_own" on public.sleep_logs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "sleep_logs_delete_own" on public.sleep_logs
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 3. Wellness Check-ins (Optional Stress, Mood, Energy, Recovery)
create table if not exists public.wellness_checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  recorded_at timestamptz not null default now(),
  stress_rating smallint check (stress_rating is null or (stress_rating >= 1 and stress_rating <= 5)),
  mood_rating smallint check (mood_rating is null or (mood_rating >= 1 and mood_rating <= 5)),
  energy_rating smallint check (energy_rating is null or (energy_rating >= 1 and energy_rating <= 5)),
  recovery_rating text check (recovery_rating is null or recovery_rating in ('fresh', 'okay', 'tired')),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists wellness_checkins_user_id_recorded_idx on public.wellness_checkins (user_id, recorded_at desc);

alter table public.wellness_checkins enable row level security;

create policy "wellness_checkins_select_own" on public.wellness_checkins
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "wellness_checkins_insert_own" on public.wellness_checkins
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "wellness_checkins_update_own" on public.wellness_checkins
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "wellness_checkins_delete_own" on public.wellness_checkins
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 4. Habit Definitions & Logs
create table if not exists public.habit_definitions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(name) >= 1 and char_length(name) <= 100),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists habit_definitions_user_id_idx on public.habit_definitions (user_id, is_active);

alter table public.habit_definitions enable row level security;

create policy "habit_definitions_select_own" on public.habit_definitions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "habit_definitions_insert_own" on public.habit_definitions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "habit_definitions_update_own" on public.habit_definitions
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "habit_definitions_delete_own" on public.habit_definitions
  for delete to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.habit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  habit_id uuid not null references public.habit_definitions (id) on delete cascade,
  log_date date not null,
  status text not null default 'completed' check (status in ('completed', 'skipped')),
  created_at timestamptz not null default now(),
  unique (habit_id, log_date)
);

create index if not exists habit_logs_user_date_idx on public.habit_logs (user_id, log_date desc);

alter table public.habit_logs enable row level security;

create policy "habit_logs_select_own" on public.habit_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "habit_logs_insert_own" on public.habit_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "habit_logs_update_own" on public.habit_logs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "habit_logs_delete_own" on public.habit_logs
  for delete to authenticated using ((select auth.uid()) = user_id);

-- 5. Daily Activity & Quick Fiber Logs (Steps + Fiber grams before full Meal Catalogue)
create table if not exists public.daily_activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  log_date date not null,
  steps integer not null default 0 check (steps >= 0 and steps <= 150000),
  fiber_g integer not null default 0 check (fiber_g >= 0 and fiber_g <= 250),
  updated_at timestamptz not null default now(),
  unique (user_id, log_date)
);

create index if not exists daily_activity_logs_user_date_idx on public.daily_activity_logs (user_id, log_date desc);

create trigger daily_activity_logs_set_updated_at
before update on public.daily_activity_logs
for each row execute function public.set_updated_at();

alter table public.daily_activity_logs enable row level security;

create policy "daily_activity_logs_select_own" on public.daily_activity_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "daily_activity_logs_insert_own" on public.daily_activity_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "daily_activity_logs_update_own" on public.daily_activity_logs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "daily_activity_logs_delete_own" on public.daily_activity_logs
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.water_logs to authenticated;
grant select, insert, update, delete on public.sleep_logs to authenticated;
grant select, insert, update, delete on public.wellness_checkins to authenticated;
grant select, insert, update, delete on public.habit_definitions to authenticated;
grant select, insert, update, delete on public.habit_logs to authenticated;
grant select, insert, update, delete on public.daily_activity_logs to authenticated;
