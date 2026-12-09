import { Suspense, lazy, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Header } from './components/common/Header';
import { NavSection, Sidebar } from './components/common/Sidebar';
import { SkeletonCard } from './components/common/SkeletonCard';
import { StateBanner } from './components/common/StateBanner';
import { ToastContainer } from './components/common/ToastContainer';
import { NeedRequestModal } from './components/dashboard/NeedRequestModal';
import { OrderTimeline } from './components/dashboard/OrderTimeline';
import { SupplierDirectory } from './components/dashboard/SupplierDirectory';
import { SwarmFeed } from './components/dashboard/SwarmFeed';
import { SwarmGraph } from './components/dashboard/SwarmGraph';
import { HeroLanding } from './components/hero/HeroLanding';
import { HumanChainSection } from './components/humanity/HumanChainSection';
import { MoralValuesBar } from './components/humanity/MoralValuesBar';
import { QuotesBanner } from './components/humanity/QuotesBanner';
import { useSwarmEngine } from './hooks/useSwarmEngine';

const LazyMissionMap = lazy(() => import('./components/dashboard/MissionMap'));

export function App() {
  const { t } = useTranslation();
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [sosModalOpen, setSosModalOpen] = useState(false);

  const {
    dangerZones,
    suppliers,
    vehicles,
    orders,
    swarmLogs,
    weather,
    activeAgents,
    loading,
    dispatching,
    isOffline,
    weatherError,
    toasts,
    serviceStatus,
    metrics,
    dismissToast,
    pollWeatherNow,
    submitNeedRequest,
    simulateFloodSurge,
    markOrderDelivered,
    resetDemoScenario
  } = useSwarmEngine();

  const handleNavSelect = (section: NavSection) => {
    setActiveSection(section);
    const idMap: Record<NavSection, string> = {
      overview: 'section-hero',
      dashboard: 'section-dashboard',
      swarm: 'section-swarm',
      orders: 'section-orders',
      suppliers: 'section-suppliers'
    };
    const el = document.getElementById(idMap[section]);
    if (el && typeof el.scrollIntoView === 'function') {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="min-h-screen text-slate-100">
      <Header
        serviceStatus={serviceStatus}
        isOffline={isOffline}
        onOpenSos={() => setSosModalOpen(true)}
      />

      <div className="mx-auto grid max-w-[1600px] grid-cols-1 gap-5 px-4 py-5 lg:grid-cols-[260px_1fr] lg:px-6">
        <Sidebar
          activeSection={activeSection}
          onSelectSection={handleNavSelect}
          weather={weather}
          onPollWeather={() => void pollWeatherNow()}
          onSimulateSurge={() => void simulateFloodSurge()}
          onResetDemo={resetDemoScenario}
        />

        <main id="main-content" className="min-w-0 space-y-5">
          {isOffline && <StateBanner kind="offline" message={t('status.offline')} />}
          {weatherError && <StateBanner kind="error" message={t('status.errorWeather')} />}

          <div id="section-hero" className="space-y-4">
            <HeroLanding
              onOpenSos={() => setSosModalOpen(true)}
              onLaunchMission={() => handleNavSelect('dashboard')}
            />
            <QuotesBanner />
            <MoralValuesBar />
          </div>

          {loading ? (
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <SkeletonCard label={t('status.loading')} heightClass="h-96" />
              </div>
              <div className="lg:col-span-4">
                <SkeletonCard label={t('status.loading')} heightClass="h-96" />
              </div>
            </div>
          ) : (
            <>
              <div id="section-dashboard" className="grid gap-5 xl:grid-cols-12">
                <div className="space-y-5 xl:col-span-8">
                  <Suspense fallback={<SkeletonCard label="Loading live map..." heightClass="h-96" />}>
                    <LazyMissionMap
                      dangerZones={dangerZones}
                      suppliers={suppliers}
                      vehicles={vehicles}
                      orders={orders}
                      googleMapsLive={serviceStatus.googleMaps === 'live'}
                    />
                  </Suspense>

                  <div id="section-swarm">
                    <SwarmGraph activeAgents={activeAgents} />
                  </div>
                </div>

                <div className="xl:col-span-4">
                  <SwarmFeed logs={swarmLogs} dangerZones={dangerZones} />
                </div>
              </div>

              <div id="section-orders">
                <OrderTimeline
                  orders={orders}
                  onMarkDelivered={(id) => void markOrderDelivered(id)}
                />
              </div>

              <div id="section-suppliers">
                <SupplierDirectory suppliers={suppliers} />
              </div>

              <HumanChainSection metrics={metrics} />
            </>
          )}
        </main>
      </div>

      <NeedRequestModal
        open={sosModalOpen}
        submitting={dispatching}
        onClose={() => setSosModalOpen(false)}
        onSubmit={async (input) => {
          await submitNeedRequest(input);
        }}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}

export default App;
