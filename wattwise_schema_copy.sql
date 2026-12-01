-- ============================================================================
-- WattWise — Supabase PostgreSQL Database Schema & Row Level Security (RLS)
-- Execute this script in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper function to auto-update updated_at columns
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- A. PROFILES
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null default 'Homeowner',
  default_rate_per_unit numeric(10, 2) not null default 7.80 check (default_rate_per_unit >= 0),
  household_members integer not null default 1 check (household_members >= 1 and household_members <= 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_user_id on public.profiles(user_id);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- B. ROOMS
-- ----------------------------------------------------------------------------
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  room_name text not null,
  room_type text not null check (
    room_type in ('Living Room', 'Kitchen', 'Bedroom', 'Dining Room', 'Bathroom', 'Other')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_rooms_user_id on public.rooms(user_id);

drop trigger if exists trg_rooms_updated_at on public.rooms;
create trigger trg_rooms_updated_at
before update on public.rooms
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- C. APPLIANCES
-- ----------------------------------------------------------------------------
create table if not exists public.appliances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade,
  appliance_name text not null,
  appliance_type text not null check (
    appliance_type in (
      'AC',
      'Refrigerator',
      'Television',
      'Washing Machine',
      'Ceiling Fan',
      'Lights',
      'Water Heater',
      'Other'
    )
  ),
  rated_power_watts numeric(10, 2) not null check (rated_power_watts >= 0),
  estimated_hours_per_day numeric(5, 2) not null check (estimated_hours_per_day >= 0 and estimated_hours_per_day <= 24),
  estimated_days_per_month integer not null check (estimated_days_per_month >= 0 and estimated_days_per_month <= 31),
  is_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_appliances_user_id on public.appliances(user_id);
create index if not exists idx_appliances_room_id on public.appliances(room_id);

drop trigger if exists trg_appliances_updated_at on public.appliances;
create trigger trg_appliances_updated_at
before update on public.appliances
for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- D. ENERGY READINGS
-- ----------------------------------------------------------------------------
create table if not exists public.energy_readings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  appliance_id uuid null references public.appliances(id) on delete set null,
  room_id uuid null references public.rooms(id) on delete set null,
  consumption_kwh numeric(10, 3) not null check (consumption_kwh >= 0),
  reading_date date not null,
  source text not null check (source in ('manual_entry', 'appliance_estimate')),
  notes text null,
  created_at timestamptz not null default now()
);

create index if not exists idx_readings_user_date on public.energy_readings(user_id, reading_date desc);
create index if not exists idx_readings_room_id on public.energy_readings(room_id);
create index if not exists idx_readings_appliance_id on public.energy_readings(appliance_id);

-- ----------------------------------------------------------------------------
-- E. BILL PREDICTIONS
-- ----------------------------------------------------------------------------
create table if not exists public.bill_predictions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  units_kwh numeric(10, 2) not null check (units_kwh >= 0),
  billing_days integer not null check (billing_days >= 1 and billing_days <= 365),
  rate_per_unit numeric(10, 2) not null check (rate_per_unit >= 0),
  fixed_charge numeric(10, 2) not null default 0 check (fixed_charge >= 0),
  previous_month_units numeric(10, 2) null check (previous_month_units is null or previous_month_units >= 0),
  estimated_energy_charge numeric(12, 2) not null,
  estimated_total_bill numeric(12, 2) not null,
  daily_average_units numeric(10, 3) not null,
  daily_average_cost numeric(10, 2) not null,
  usage_change_percent numeric(8, 2) null,
  created_at timestamptz not null default now()
);

create index if not exists idx_predictions_user_created on public.bill_predictions(user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- F. MONTHLY BILLS
-- ----------------------------------------------------------------------------
create table if not exists public.monthly_bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  billing_month text not null check (billing_month ~ '^\d{4}-(0[1-9]|1[0-2])$'),
  units_consumed numeric(10, 2) not null check (units_consumed >= 0),
  actual_bill_amount numeric(12, 2) not null check (actual_bill_amount >= 0),
  notes text null,
  created_at timestamptz not null default now(),
  constraint uq_monthly_bills_user_month unique (user_id, billing_month)
);

create index if not exists idx_monthly_bills_user_month on public.monthly_bills(user_id, billing_month desc);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS) & OWNERSHIP POLICIES
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.appliances enable row level security;
alter table public.energy_readings enable row level security;
alter table public.bill_predictions enable row level security;
alter table public.monthly_bills enable row level security;

-- Profiles policies
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = user_id);
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = user_id);
drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "profiles_delete_own" on public.profiles;
create policy "profiles_delete_own" on public.profiles
  for delete using (auth.uid() = user_id);

-- Rooms policies
drop policy if exists "rooms_select_own" on public.rooms;
create policy "rooms_select_own" on public.rooms
  for select using (auth.uid() = user_id);
drop policy if exists "rooms_insert_own" on public.rooms;
create policy "rooms_insert_own" on public.rooms
  for insert with check (auth.uid() = user_id);
drop policy if exists "rooms_update_own" on public.rooms;
create policy "rooms_update_own" on public.rooms
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "rooms_delete_own" on public.rooms;
create policy "rooms_delete_own" on public.rooms
  for delete using (auth.uid() = user_id);

-- Appliances policies
drop policy if exists "appliances_select_own" on public.appliances;
create policy "appliances_select_own" on public.appliances
  for select using (auth.uid() = user_id);
drop policy if exists "appliances_insert_own" on public.appliances;
create policy "appliances_insert_own" on public.appliances
  for insert with check (auth.uid() = user_id);
drop policy if exists "appliances_update_own" on public.appliances;
create policy "appliances_update_own" on public.appliances
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "appliances_delete_own" on public.appliances;
create policy "appliances_delete_own" on public.appliances
  for delete using (auth.uid() = user_id);

-- Energy readings policies
drop policy if exists "readings_select_own" on public.energy_readings;
create policy "readings_select_own" on public.energy_readings
  for select using (auth.uid() = user_id);
drop policy if exists "readings_insert_own" on public.energy_readings;
create policy "readings_insert_own" on public.energy_readings
  for insert with check (auth.uid() = user_id);
drop policy if exists "readings_update_own" on public.energy_readings;
create policy "readings_update_own" on public.energy_readings
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "readings_delete_own" on public.energy_readings;
create policy "readings_delete_own" on public.energy_readings
  for delete using (auth.uid() = user_id);

-- Bill predictions policies
drop policy if exists "predictions_select_own" on public.bill_predictions;
create policy "predictions_select_own" on public.bill_predictions
  for select using (auth.uid() = user_id);
drop policy if exists "predictions_insert_own" on public.bill_predictions;
create policy "predictions_insert_own" on public.bill_predictions
  for insert with check (auth.uid() = user_id);
drop policy if exists "predictions_delete_own" on public.bill_predictions;
create policy "predictions_delete_own" on public.bill_predictions
  for delete using (auth.uid() = user_id);

-- Monthly bills policies
drop policy if exists "monthly_bills_select_own" on public.monthly_bills;
create policy "monthly_bills_select_own" on public.monthly_bills
  for select using (auth.uid() = user_id);
drop policy if exists "monthly_bills_insert_own" on public.monthly_bills;
create policy "monthly_bills_insert_own" on public.monthly_bills
  for insert with check (auth.uid() = user_id);
drop policy if exists "monthly_bills_update_own" on public.monthly_bills;
create policy "monthly_bills_update_own" on public.monthly_bills
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "monthly_bills_delete_own" on public.monthly_bills;
create policy "monthly_bills_delete_own" on public.monthly_bills
  for delete using (auth.uid() = user_id);

-- Auto-create profile row on new Supabase Auth user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (user_id, display_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1), 'Homeowner')
  )
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
