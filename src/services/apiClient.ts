import type {
  AnalyticsOverviewData,
  ApplianceBreakdownData,
  ApplianceData,
  AppliancePayload,
  AuthMode,
  BillPredictionData,
  BillPredictRequestPayload,
  ConsumptionTrendDataPoint,
  EnergyReadingData,
  MonthlyBillData,
  ProfileData,
  ReadingSource,
  RecommendationData,
  RoomBreakdownData,
  RoomSummaryData,
  RoomType,
} from '../types/energy';

function resolveApiBaseUrl(): string {
  const configured = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  if (import.meta.env.DEV) {
    return 'http://127.0.0.1:8001';
  }
  return '';
}

const API_BASE_URL = resolveApiBaseUrl();

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

type TokenGetter = () => string | null;
type UnauthorizedHandler = (message: string) => void;

let tokenGetter: TokenGetter = () => null;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function configureApiAuth(
  getToken: TokenGetter,
  onUnauthorized: UnauthorizedHandler
) {
  tokenGetter = getToken;
  unauthorizedHandler = onUnauthorized;
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  requiresAuth = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }

  if (requiresAuth) {
    const token = tokenGetter();
    if (!token) {
      throw new ApiError('Please sign in to access your WattWise data.', 401);
    }
    headers.set('Authorization', `Bearer ${token}`);
  }

  if (!API_BASE_URL) {
    throw new ApiError(
      'Backend API URL is not configured. Set VITE_API_BASE_URL in your deployment environment.',
      0
    );
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch {
    throw new ApiError(
      'Unable to reach the WattWise backend server. Please verify it is running.',
      0
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    const detail =
      typeof body === 'object' && body !== null && 'detail' in body
        ? String((body as { detail: unknown }).detail)
        : `Request failed with status ${response.status}`;

    if (response.status === 401 && requiresAuth && unauthorizedHandler) {
      unauthorizedHandler(detail || 'Your session expired. Please sign in again.');
    }
    throw new ApiError(detail, response.status);
  }

  return body as T;
}

export const apiClient = {
  getPublicConfig(): Promise<{ auth_mode: AuthMode; environment: string }> {
    return request('/api/config', {}, false);
  },

  localSignup(payload: {
    email: string;
    password: string;
    display_name: string;
  }): Promise<{ access_token: string; profile: ProfileData }> {
    return request(
      '/api/auth/signup',
      { method: 'POST', body: JSON.stringify(payload) },
      false
    );
  },

  localLogin(payload: {
    email: string;
    password: string;
  }): Promise<{ access_token: string; profile: ProfileData }> {
    return request(
      '/api/auth/login',
      { method: 'POST', body: JSON.stringify(payload) },
      false
    );
  },

  getProfile(): Promise<ProfileData> {
    return request('/api/profile');
  },

  updateProfile(payload: {
    display_name?: string;
    default_rate_per_unit?: number;
    household_members?: number;
  }): Promise<ProfileData> {
    return request('/api/profile', {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  loadStarterHome(): Promise<{
    message: string;
    rooms_created: number;
    appliances_created: number;
  }> {
    return request('/api/setup/starter-home', { method: 'POST' });
  },

  getRooms(): Promise<RoomSummaryData[]> {
    return request('/api/rooms');
  },

  createRoom(payload: {
    room_name: string;
    room_type: RoomType;
  }): Promise<RoomSummaryData> {
    return request('/api/rooms', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateRoom(
    roomId: string,
    payload: { room_name?: string; room_type?: RoomType }
  ): Promise<RoomSummaryData> {
    return request(`/api/rooms/${roomId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteRoom(roomId: string): Promise<void> {
    return request(`/api/rooms/${roomId}`, { method: 'DELETE' });
  },

  getAppliances(roomId?: string): Promise<ApplianceData[]> {
    const query = roomId ? `?room_id=${encodeURIComponent(roomId)}` : '';
    return request(`/api/appliances${query}`);
  },

  createAppliance(payload: AppliancePayload): Promise<ApplianceData> {
    return request('/api/appliances', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateAppliance(
    applianceId: string,
    payload: Partial<AppliancePayload>
  ): Promise<ApplianceData> {
    return request(`/api/appliances/${applianceId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteAppliance(applianceId: string): Promise<void> {
    return request(`/api/appliances/${applianceId}`, { method: 'DELETE' });
  },

  getReadings(params?: {
    start_date?: string;
    end_date?: string;
    room_id?: string;
  }): Promise<EnergyReadingData[]> {
    const search = new URLSearchParams();
    if (params?.start_date) search.set('start_date', params.start_date);
    if (params?.end_date) search.set('end_date', params.end_date);
    if (params?.room_id) search.set('room_id', params.room_id);
    const qs = search.toString();
    return request(`/api/readings${qs ? `?${qs}` : ''}`);
  },

  createReading(payload: {
    room_id?: string | null;
    appliance_id?: string | null;
    consumption_kwh: number;
    reading_date: string;
    source?: ReadingSource;
    notes?: string;
  }): Promise<EnergyReadingData> {
    return request('/api/readings', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAnalyticsOverview(params?: {
    start_date?: string;
    end_date?: string;
  }): Promise<AnalyticsOverviewData> {
    const search = new URLSearchParams();
    if (params?.start_date) search.set('start_date', params.start_date);
    if (params?.end_date) search.set('end_date', params.end_date);
    const qs = search.toString();
    return request(`/api/analytics/overview${qs ? `?${qs}` : ''}`);
  },

  getConsumptionTrend(params: {
    period: 'daily' | 'monthly';
    start_date?: string;
    end_date?: string;
  }): Promise<ConsumptionTrendDataPoint[]> {
    const search = new URLSearchParams({ period: params.period });
    if (params.start_date) search.set('start_date', params.start_date);
    if (params.end_date) search.set('end_date', params.end_date);
    return request(`/api/analytics/consumption?${search.toString()}`);
  },

  getApplianceAnalytics(): Promise<ApplianceBreakdownData[]> {
    return request('/api/analytics/appliances');
  },

  getRoomAnalytics(): Promise<RoomBreakdownData[]> {
    return request('/api/analytics/rooms');
  },

  predictBill(payload: BillPredictRequestPayload): Promise<BillPredictionData> {
    return request('/api/predict', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getRecentPredictions(): Promise<BillPredictionData[]> {
    return request('/api/predictions');
  },

  getBills(): Promise<MonthlyBillData[]> {
    return request('/api/bills');
  },

  createBill(payload: {
    billing_month: string;
    units_consumed: number;
    actual_bill_amount: number;
    notes?: string;
  }): Promise<MonthlyBillData> {
    return request('/api/bills', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  deleteBill(billId: string): Promise<void> {
    return request(`/api/bills/${billId}`, { method: 'DELETE' });
  },

  getRecommendations(): Promise<RecommendationData[]> {
    return request('/api/recommendations');
  },
};
