alter table public.profiles enable row level security;
alter table public.rooms enable row level security;
alter table public.appliances enable row level security;
alter table public.energy_readings enable row level security;
alter table public.bill_predictions enable row level security;
alter table public.monthly_bills enable row level security;

drop policy if exists "profiles_select_own" on public.profiles; create policy "profiles_select_own" on public.profiles for select using (auth.uid() = user_id);
drop policy if exists "profiles_insert_own" on public.profiles; create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = user_id);
drop policy if exists "profiles_update_own" on public.profiles; create policy "profiles_update_own" on public.profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "profiles_delete_own" on public.profiles; create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = user_id);

drop policy if exists "rooms_select_own" on public.rooms; create policy "rooms_select_own" on public.rooms for select using (auth.uid() = user_id);
drop policy if exists "rooms_insert_own" on public.rooms; create policy "rooms_insert_own" on public.rooms for insert with check (auth.uid() = user_id);
drop policy if exists "rooms_update_own" on public.rooms; create policy "rooms_update_own" on public.rooms for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "rooms_delete_own" on public.rooms; create policy "rooms_delete_own" on public.rooms for delete using (auth.uid() = user_id);

drop policy if exists "appliances_select_own" on public.appliances; create policy "appliances_select_own" on public.appliances for select using (auth.uid() = user_id);
drop policy if exists "appliances_insert_own" on public.appliances; create policy "appliances_insert_own" on public.appliances for insert with check (auth.uid() = user_id);
drop policy if exists "appliances_update_own" on public.appliances; create policy "appliances_update_own" on public.appliances for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "appliances_delete_own" on public.appliances; create policy "appliances_delete_own" on public.appliances for delete using (auth.uid() = user_id);

drop policy if exists "readings_select_own" on public.energy_readings; create policy "readings_select_own" on public.energy_readings for select using (auth.uid() = user_id);
drop policy if exists "readings_insert_own" on public.energy_readings; create policy "readings_insert_own" on public.energy_readings for insert with check (auth.uid() = user_id);
drop policy if exists "readings_update_own" on public.energy_readings; create policy "readings_update_own" on public.energy_readings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "readings_delete_own" on public.energy_readings; create policy "readings_delete_own" on public.energy_readings for delete using (auth.uid() = user_id);

drop policy if exists "predictions_select_own" on public.bill_predictions; create policy "predictions_select_own" on public.bill_predictions for select using (auth.uid() = user_id);
drop policy if exists "predictions_insert_own" on public.bill_predictions; create policy "predictions_insert_own" on public.bill_predictions for insert with check (auth.uid() = user_id);
drop policy if exists "predictions_delete_own" on public.bill_predictions; create policy "predictions_delete_own" on public.bill_predictions for delete using (auth.uid() = user_id);

drop policy if exists "monthly_bills_select_own" on public.monthly_bills; create policy "monthly_bills_select_own" on public.monthly_bills for select using (auth.uid() = user_id);
drop policy if exists "monthly_bills_insert_own" on public.monthly_bills; create policy "monthly_bills_insert_own" on public.monthly_bills for insert with check (auth.uid() = user_id);
drop policy if exists "monthly_bills_update_own" on public.monthly_bills; create policy "monthly_bills_update_own" on public.monthly_bills for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "monthly_bills_delete_own" on public.monthly_bills; create policy "monthly_bills_delete_own" on public.monthly_bills for delete using (auth.uid() = user_id);
