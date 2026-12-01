export type NavPage =
  | 'dashboard'
  | 'analytics'
  | 'predictor'
  | 'appliances'
  | 'history'
  | 'settings';

export type RoomType =
  | 'Living Room'
  | 'Kitchen'
  | 'Bedroom'
  | 'Dining Room'
  | 'Bathroom'
  | 'Other';

export type ApplianceType =
  | 'AC'
  | 'Refrigerator'
  | 'Television'
  | 'Washing Machine'
  | 'Ceiling Fan'
  | 'Lights'
  | 'Water Heater'
  | 'Other';

export type ReadingSource = 'manual_entry' | 'appliance_estimate';

export type AuthMode = 'supabase' | 'local_dev' | 'unconfigured';

export interface ProfileData {
  id: string;
  user_id: string;
  email: string | null;
  display_name: string;
  default_rate_per_unit: number;
  household_members: number;
  created_at: string;
  updated_at: string;
}

export interface ApplianceData {
  id: string;
  room_id: string;
  room_name: string | null;
  appliance_name: string;
  appliance_type: ApplianceType;
  rated_power_watts: number;
  estimated_hours_per_day: number;
  estimated_days_per_month: number;
  is_enabled: boolean;
  estimated_monthly_kwh: number;
  estimated_monthly_cost_inr: number;
  data_source: string;
  created_at: string;
  updated_at: string;
}

export interface AppliancePayload {
  room_id: string;
  appliance_name: string;
  appliance_type: ApplianceType;
  rated_power_watts: number;
  estimated_hours_per_day: number;
  estimated_days_per_month: number;
  is_enabled: boolean;
}

export interface RoomSummaryData {
  id: string;
  room_name: string;
  room_type: RoomType;
  appliance_count: number;
  active_appliance_count: number;
  estimated_monthly_kwh: number;
  estimated_monthly_cost_inr: number;
  recorded_readings_kwh: number;
  appliances: ApplianceData[];
  usage_summary: string;
  created_at: string;
  updated_at: string;
}

export interface EnergyReadingData {
  id: string;
  appliance_id: string | null;
  room_id: string | null;
  appliance_name: string | null;
  room_name: string | null;
  consumption_kwh: number;
  reading_date: string;
  source: ReadingSource;
  notes: string | null;
  created_at: string;
}

export interface BillPredictRequestPayload {
  monthly_units: number;
  billing_days: number;
  rate_per_unit: number;
  fixed_charge: number;
  previous_month_units?: number | null;
}

export interface BillPredictionData {
  id: string | null;
  monthly_units: number;
  billing_days: number;
  rate_per_unit: number;
  fixed_charge: number;
  previous_month_units: number | null;
  estimated_energy_charge: number;
  estimated_total_bill: number;
  daily_average_units: number;
  daily_average_cost: number;
  usage_change_percent: number | null;
  tips: string[];
  disclaimer: string;
  created_at: string | null;
}

export interface MonthlyBillData {
  id: string;
  billing_month: string;
  units_consumed: number;
  actual_bill_amount: number;
  notes: string | null;
  usage_change_percent: number | null;
  created_at: string;
}

export interface ConsumptionTrendDataPoint {
  label: string;
  period_key: string;
  consumption_kwh: number;
  estimated_cost_inr: number;
  data_source: string;
}

export interface ApplianceBreakdownData {
  appliance_id: string | null;
  appliance_name: string;
  appliance_type: string;
  estimated_kwh: number;
  recorded_kwh: number;
  share_percent: number;
  data_source: string;
}

export interface RoomBreakdownData {
  room_id: string;
  room_name: string;
  room_type: string;
  appliance_count: number;
  estimated_kwh: number;
  recorded_kwh: number;
  estimated_cost_inr: number;
  data_source: string;
}

export interface AnalyticsOverviewData {
  total_recorded_kwh: number;
  total_estimated_appliance_kwh: number;
  effective_monthly_kwh: number;
  estimated_cost_inr: number;
  daily_average_kwh: number;
  previous_period_kwh: number | null;
  period_change_percent: number | null;
  efficiency_indicator: number | null;
  data_origin: string;
  room_count: number;
  appliance_count: number;
  active_appliance_count: number;
  reading_count: number;
  appliance_breakdown: ApplianceBreakdownData[];
  room_breakdown: RoomBreakdownData[];
}

export interface RecommendationData {
  id: string;
  title: string;
  description: string;
  category: 'Cooling' | 'Lighting' | 'Standby' | 'Monitoring' | 'Trends';
  impact: 'High Impact' | 'Medium Impact' | 'Quick Win';
  estimated_savings_inr: number | null;
  based_on: string;
}
