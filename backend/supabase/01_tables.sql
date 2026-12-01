create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(), user_id uuid not null unique references auth.users(id) on delete cascade,
  display_name text not null default 'Homeowner', default_rate_per_unit numeric(10, 2) not null default 7.80, household_members integer not null default 1,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  room_name text not null, room_type text not null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.appliances (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  room_id uuid not null references public.rooms(id) on delete cascade, appliance_name text not null, appliance_type text not null,
  rated_power_watts numeric(10, 2) not null, estimated_hours_per_day numeric(5, 2) not null, estimated_days_per_month integer not null,
  is_enabled boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.energy_readings (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  appliance_id uuid null references public.appliances(id) on delete set null, room_id uuid null references public.rooms(id) on delete set null,
  consumption_kwh numeric(10, 3) not null, reading_date date not null, source text not null, notes text null,
  created_at timestamptz not null default now()
);

create table if not exists public.bill_predictions (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  units_kwh numeric(10, 2) not null, billing_days integer not null, rate_per_unit numeric(10, 2) not null,
  fixed_charge numeric(10, 2) not null default 0, previous_month_units numeric(10, 2) null,
  estimated_energy_charge numeric(12, 2) not null, estimated_total_bill numeric(12, 2) not null,
  daily_average_units numeric(10, 3) not null, daily_average_cost numeric(10, 2) not null, usage_change_percent numeric(8, 2) null,
  created_at timestamptz not null default now()
);

create table if not exists public.monthly_bills (
  id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
  billing_month text not null, units_consumed numeric(10, 2) not null, actual_bill_amount numeric(12, 2) not null,
  notes text null, created_at timestamptz not null default now()
);
