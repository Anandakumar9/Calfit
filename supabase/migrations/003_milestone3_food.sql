-- Milestone 3 Food Catalogue, Meal Logs & 7-Day Meal Plans

create table if not exists public.meal_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  logged_at timestamptz not null default now(),
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'snack', 'dinner')),
  food_catalog_id text,
  food_name text not null check (char_length(food_name) >= 1 and char_length(food_name) <= 150),
  quantity numeric(7, 2) not null check (quantity > 0 and quantity <= 5000),
  unit text not null check (char_length(unit) >= 1 and char_length(unit) <= 40),
  nutrition_snapshot jsonb not null,
  notes text,
  is_favourite boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists meal_logs_user_logged_idx on public.meal_logs (user_id, logged_at desc);

alter table public.meal_logs enable row level security;

create policy "meal_logs_select_own" on public.meal_logs
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "meal_logs_insert_own" on public.meal_logs
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "meal_logs_update_own" on public.meal_logs
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "meal_logs_delete_own" on public.meal_logs
  for delete to authenticated using ((select auth.uid()) = user_id);

create table if not exists public.meal_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  plan_data jsonb not null,
  created_at timestamptz not null default now(),
  user_approved_at timestamptz
);

create index if not exists meal_plans_user_created_idx on public.meal_plans (user_id, created_at desc);

alter table public.meal_plans enable row level security;

create policy "meal_plans_select_own" on public.meal_plans
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "meal_plans_insert_own" on public.meal_plans
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "meal_plans_update_own" on public.meal_plans
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "meal_plans_delete_own" on public.meal_plans
  for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.meal_logs to authenticated;
grant select, insert, update, delete on public.meal_plans to authenticated;
