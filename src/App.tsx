import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, ArrowRight, Calculator, CheckCircle2, Loader2 } from 'lucide-react';
import type {
  AnalyticsOverviewData,
  ApplianceData,
  AppliancePayload,
  ConsumptionTrendDataPoint,
  EnergyReadingData,
  MonthlyBillData,
  NavPage,
  RecommendationData,
  RoomSummaryData,
  RoomType,
} from './types/energy';
import { useAuth } from './context/AuthContext';
import { apiClient } from './services/apiClient';
import { Sidebar } from './components/layout/Sidebar';
import { TopHeader } from './components/layout/TopHeader';
import { StatsOverview } from './components/dashboard/StatsOverview';
import { SmartHomeView } from './components/dashboard/SmartHomeView';
import { ApplianceGrid } from './components/dashboard/ApplianceGrid';
import { EnergyAnalyticsSection } from './components/analytics/EnergyAnalyticsSection';
import { BillPredictorPage } from './components/predictor/BillPredictorPage';
import { HistorySection } from './components/history/HistorySection';
import { EnergyTipsSection } from './components/tips/EnergyTipsSection';
import { SettingsSection } from './components/settings/SettingsSection';
import { WelcomePage } from './components/welcome/WelcomePage';
import { AuthScreen } from './components/auth/AuthScreen';

export function App() {
  const {
    isLoadingSession,
    isAuthenticated,
    profile,
    signOut,
    refreshProfile,
  } = useAuth();

  const [showWelcome, setShowWelcome] = useState(true);
  const [activePage, setActivePage] = useState<NavPage>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [applianceFilterRoom, setApplianceFilterRoom] = useState<string | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [trendPeriod, setTrendPeriod] = useState<'daily' | 'monthly'>('daily');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const [rooms, setRooms] = useState<RoomSummaryData[]>([]);
  const [appliances, setAppliances] = useState<ApplianceData[]>([]);
  const [readings, setReadings] = useState<EnergyReadingData[]>([]);
  const [overview, setOverview] = useState<AnalyticsOverviewData | null>(null);
  const [trend, setTrend] = useState<ConsumptionTrendDataPoint[]>([]);
  const [bills, setBills] = useState<MonthlyBillData[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationData[]>([]);

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const notifySuccess = (message: string) => {
    setStatusNotice(message);
    window.setTimeout(() => {
      setStatusNotice((curr) => (curr === message ? null : curr));
    }, 3000);
  };

  const loadWorkspaceData = useCallback(async () => {
    if (!isAuthenticated) return;
    setIsLoadingData(true);
    setDataError(null);
    try {
      const dateParams = {
        start_date: startDate || undefined,
        end_date: endDate || undefined,
      };
      const [
        roomsRes,
        appliancesRes,
        readingsRes,
        overviewRes,
        trendRes,
        billsRes,
        tipsRes,
      ] = await Promise.all([
        apiClient.getRooms(),
        apiClient.getAppliances(),
        apiClient.getReadings(dateParams),
        apiClient.getAnalyticsOverview(dateParams),
        apiClient.getConsumptionTrend({ period: trendPeriod, ...dateParams }),
        apiClient.getBills(),
        apiClient.getRecommendations(),
      ]);

      setRooms(roomsRes);
      setAppliances(appliancesRes);
      setReadings(readingsRes);
      setOverview(overviewRes);
      setTrend(trendRes);
      setBills(billsRes);
      setRecommendations(tipsRes);

      setSelectedRoomId((prev) => {
        if (prev && roomsRes.some((r) => r.id === prev)) return prev;
        return roomsRes[0]?.id ?? null;
      });
    } catch (err) {
      setDataError(
        err instanceof Error ? err.message : 'Unable to load WattWise data.'
      );
    } finally {
      setIsLoadingData(false);
    }
  }, [isAuthenticated, startDate, endDate, trendPeriod]);

  useEffect(() => {
    if (isAuthenticated && !showWelcome) {
      void loadWorkspaceData();
    }
  }, [isAuthenticated, showWelcome, loadWorkspaceData]);

  const handleToggleAppliance = async (appliance: ApplianceData) => {
    try {
      setDataError(null);
      await apiClient.updateAppliance(appliance.id, {
        is_enabled: !appliance.is_enabled,
      });
      await loadWorkspaceData();
      notifySuccess(
        `${appliance.appliance_name} ${!appliance.is_enabled ? 'enabled' : 'disabled'} (simulated control).`
      );
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to update appliance.');
    }
  };

  const handleCreateRoom = async (payload: {
    room_name: string;
    room_type: RoomType;
  }) => {
    const created = await apiClient.createRoom(payload);
    setSelectedRoomId(created.id);
    await loadWorkspaceData();
    notifySuccess(`Room "${created.room_name}" added.`);
  };

  const handleUpdateRoom = async (
    roomId: string,
    payload: { room_name: string; room_type: RoomType }
  ) => {
    await apiClient.updateRoom(roomId, payload);
    await loadWorkspaceData();
    notifySuccess(`Room "${payload.room_name}" updated.`);
  };

  const handleDeleteRoom = async (roomId: string) => {
    try {
      setDataError(null);
      await apiClient.deleteRoom(roomId);
      if (applianceFilterRoom === roomId) {
        setApplianceFilterRoom('all');
      }
      await loadWorkspaceData();
      notifySuccess('Room deleted.');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to delete room.');
    }
  };

  const handleLoadStarterHome = async () => {
    try {
      setDataError(null);
      await apiClient.loadStarterHome();
      await loadWorkspaceData();
      notifySuccess('Starter rooms and rated appliances loaded.');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load starter home.');
    }
  };

  const handleCreateAppliance = async (payload: AppliancePayload) => {
    await apiClient.createAppliance(payload);
    await loadWorkspaceData();
    notifySuccess(`Appliance "${payload.appliance_name}" saved.`);
  };

  const handleUpdateAppliance = async (
    id: string,
    payload: Partial<AppliancePayload>
  ) => {
    await apiClient.updateAppliance(id, payload);
    await loadWorkspaceData();
    notifySuccess('Appliance updated.');
  };

  const handleDeleteAppliance = async (id: string) => {
    try {
      setDataError(null);
      await apiClient.deleteAppliance(id);
      await loadWorkspaceData();
      notifySuccess('Appliance deleted.');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to delete appliance.');
    }
  };

  const handleCreateReading = async (payload: {
    room_id?: string | null;
    appliance_id?: string | null;
    consumption_kwh: number;
    reading_date: string;
    notes?: string;
  }) => {
    await apiClient.createReading({ ...payload, source: 'manual_entry' });
    await loadWorkspaceData();
    notifySuccess(`Logged ${payload.consumption_kwh} kWh reading.`);
  };

  const handleCreateBill = async (payload: {
    billing_month: string;
    units_consumed: number;
    actual_bill_amount: number;
    notes?: string;
  }) => {
    await apiClient.createBill(payload);
    await loadWorkspaceData();
    notifySuccess(`Monthly bill for ${payload.billing_month} saved.`);
  };

  const handleDeleteBill = async (billId: string) => {
    try {
      setDataError(null);
      await apiClient.deleteBill(billId);
      await loadWorkspaceData();
      notifySuccess('Monthly bill record deleted.');
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to delete bill record.');
    }
  };

  if (showWelcome) {
    return (
      <WelcomePage
        onEnterDashboard={() => {
          setActivePage('dashboard');
          setShowWelcome(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenPredictor={() => {
          setActivePage('predictor');
          setShowWelcome(false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    );
  }

  if (isLoadingSession) {
    return (
      <div className="min-h-screen bg-[#F6F5F1] flex flex-col items-center justify-center gap-3 text-sm text-[#5C625D]">
        <Loader2 className="h-7 w-7 animate-spin text-[#4A7C59]" />
        <p>Checking your WattWise session...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <AuthScreen onBackToWelcome={() => setShowWelcome(true)} />;
  }

  const defaultRate = profile?.default_rate_per_unit ?? 7.8;

  return (
    <div className="min-h-screen bg-[#F6F5F1] text-[#1C1F1D]">
      <Sidebar
        activePage={activePage}
        onSelectPage={(page) => {
          setActivePage(page);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onReturnWelcome={() => {
          setShowWelcome(true);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSignOut={() => void signOut()}
        profile={profile}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <TopHeader
          profile={profile}
          recommendations={recommendations}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={setActivePage}
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            if (val.trim() && activePage !== 'dashboard' && activePage !== 'appliances') {
              setActivePage('appliances');
            }
          }}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8 space-y-8">
          {statusNotice && (
            <div className="flex items-center gap-2 rounded-2xl border border-[#CFE0D4] bg-[#EBF2ED] px-4 py-3 text-xs font-medium text-[#2B5237]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4A7C59]" />
              <span>{statusNotice}</span>
            </div>
          )}

          {dataError && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#E7C2B9] bg-[#FDF2F0] px-4 py-3 text-xs text-[#A33D26]">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{dataError}</span>
              </div>
              <button
                type="button"
                onClick={() => void loadWorkspaceData()}
                className="rounded-lg bg-white px-3 py-1 font-semibold text-[#1C1F1D] border border-[#E2DFD7]"
              >
                Retry
              </button>
            </div>
          )}

          {activePage === 'dashboard' && (
            <>
              <StatsOverview
                overview={overview}
                ratePerUnitInr={defaultRate}
                isLoading={isLoadingData && !overview}
              />

              <SmartHomeView
                rooms={rooms}
                selectedRoomId={selectedRoomId}
                onSelectRoom={setSelectedRoomId}
                onToggleAppliance={handleToggleAppliance}
                onCreateRoom={handleCreateRoom}
                onUpdateRoom={handleUpdateRoom}
                onDeleteRoom={handleDeleteRoom}
                onLoadStarterHome={handleLoadStarterHome}
                isLoadingRooms={isLoadingData && rooms.length === 0 && !overview}
              />

              <ApplianceGrid
                appliances={appliances}
                rooms={rooms}
                onToggleAppliance={handleToggleAppliance}
                onCreateAppliance={handleCreateAppliance}
                onUpdateAppliance={handleUpdateAppliance}
                onDeleteAppliance={handleDeleteAppliance}
                selectedFilterRoom={applianceFilterRoom}
                onSelectFilterRoom={setApplianceFilterRoom}
                searchQuery={searchQuery}
                onClearSearch={() => setSearchQuery('')}
              />

              <EnergyAnalyticsSection
                overview={overview}
                trend={trend}
                period={trendPeriod}
                onChangePeriod={setTrendPeriod}
                startDate={startDate}
                endDate={endDate}
                onChangeDateFilter={(start, end) => {
                  setStartDate(start);
                  setEndDate(end);
                }}
                readings={readings}
                rooms={rooms}
                appliances={appliances}
                onCreateReading={handleCreateReading}
                isLoading={isLoadingData}
              />

              <section
                aria-label="Bill predictor shortcut"
                className="flex flex-col justify-between gap-4 rounded-3xl border border-[#DCE5DE] bg-[#EBF2ED]/75 p-5 sm:flex-row sm:items-center sm:p-6"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#4A7C59] text-white shadow-xs">
                    <Calculator className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-[#1C1F1D]">
                      Estimate Your Next Electricity Bill
                    </h2>
                    <p className="mt-0.5 text-sm text-[#4F5A52]">
                      Calculate and save monthly bill predictions using your unit rate and billing days.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setActivePage('predictor');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#4A7C59] px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-[#3C6849]"
                >
                  Open Bill Predictor
                  <ArrowRight className="h-4 w-4" />
                </button>
              </section>

              <EnergyTipsSection recommendations={recommendations} />
            </>
          )}

          {activePage === 'analytics' && (
            <div className="space-y-8">
              <EnergyAnalyticsSection
                overview={overview}
                trend={trend}
                period={trendPeriod}
                onChangePeriod={setTrendPeriod}
                startDate={startDate}
                endDate={endDate}
                onChangeDateFilter={(start, end) => {
                  setStartDate(start);
                  setEndDate(end);
                }}
                readings={readings}
                rooms={rooms}
                appliances={appliances}
                onCreateReading={handleCreateReading}
                isLoading={isLoadingData}
              />
              <EnergyTipsSection recommendations={recommendations} />
            </div>
          )}

          {activePage === 'predictor' && (
            <div className="space-y-8">
              <BillPredictorPage
                key={profile?.user_id}
                defaultRateInr={defaultRate}
              />
              <EnergyTipsSection recommendations={recommendations} />
            </div>
          )}

          {activePage === 'appliances' && (
            <ApplianceGrid
              appliances={appliances}
              rooms={rooms}
              onToggleAppliance={handleToggleAppliance}
              onCreateAppliance={handleCreateAppliance}
              onUpdateAppliance={handleUpdateAppliance}
              onDeleteAppliance={handleDeleteAppliance}
              selectedFilterRoom={applianceFilterRoom}
              onSelectFilterRoom={setApplianceFilterRoom}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              title="All Household Appliances"
              subtitle="Add, edit, delete, and toggle simulated enabled states persisted in your database."
            />
          )}

          {activePage === 'history' && (
            <HistorySection
              bills={bills}
              onCreateBill={handleCreateBill}
              onDeleteBill={handleDeleteBill}
              isLoading={isLoadingData && bills.length === 0}
            />
          )}

          {activePage === 'settings' && (
            <SettingsSection
              key={profile?.updated_at}
              profile={profile}
              onProfileUpdated={async () => {
                await refreshProfile();
                await loadWorkspaceData();
              }}
            />
          )}
        </main>

        <footer className="mx-auto w-full max-w-[1440px] border-t border-[#E6E3DC] px-4 py-5 text-xs text-[#737974] sm:px-6 lg:px-8 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <span>
            WattWise — Electricity Bill Predictor (Full-Stack DTI Project)
          </span>
          <span>
            Calculations use your entered readings, appliance ratings, and tariff rates (not an official utility feed).
          </span>
        </footer>
      </div>
    </div>
  );
}

export default App;
