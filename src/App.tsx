import React, { useState } from 'react';
import { PlatformProvider, usePlatform } from './context/PlatformContext';
import { Sidebar } from './components/layout/Sidebar';
import { TopBar } from './components/layout/TopBar';
import { ToastContainer } from './components/ui/ToastContainer';

import { OverviewPage } from './pages/OverviewPage';
import { ValueChainPage } from './pages/ValueChainPage';
import { NodeExplorerPage } from './pages/NodeExplorerPage';
import { StakeholdersPage } from './pages/StakeholdersPage';
import { EvidenceLibraryPage } from './pages/EvidenceLibraryPage';
import { ResearchWorkspacePage } from './pages/ResearchWorkspacePage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { CoconutHealthDetectionPanel } from './components/validation/CoconutHealthDetectionPanel';
import { HarvestPlannerPanel } from './components/validation/HarvestPlannerPanel';
import { CoconutClimberPanel } from './components/validation/CoconutClimberPanel';

const AppShell: React.FC = () => {
  const { activeNav } = usePlatform();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const renderPage = () => {
    switch (activeNav) {
      case 'overview':
        return <OverviewPage />;
      case 'value-chain':
        return <ValueChainPage />;
      case 'node-explorer':
        return <NodeExplorerPage />;
      case 'stakeholders':
        return <StakeholdersPage />;
      case 'evidence-library':
        return <EvidenceLibraryPage />;
      case 'research-workspace':
        return <ResearchWorkspacePage />;
      case 'reports':
        return <ReportsPage />;
      case 'solution-disease':
        return <CoconutHealthDetectionPanel />;
      case 'solution-harvest':
        return <HarvestPlannerPanel />;
      case 'solution-climber':
        return <CoconutClimberPanel />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <div className="min-h-screen h-screen flex bg-[#FAF9F6] text-[#1A1D1B] overflow-hidden">
      <Sidebar mobileOpen={mobileNavOpen} onCloseMobile={() => setMobileNavOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopBar onOpenMobileNav={() => setMobileNavOpen(true)} />

        <main className="flex-1 overflow-y-auto px-4 py-5 lg:px-7 lg:py-6">
          <div className="max-w-[1440px] mx-auto">{renderPage()}</div>
        </main>
      </div>

      <ToastContainer />
    </div>
  );
};

export function App() {
  return (
    <PlatformProvider>
      <AppShell />
    </PlatformProvider>
  );
}

export default App;
