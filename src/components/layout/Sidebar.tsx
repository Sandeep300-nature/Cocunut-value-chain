import React, { useState } from 'react';
import {
  LayoutDashboard,
  GitBranch,
  Layers,
  Users,
  BookOpen,
  FlaskConical,
  FileText,
  Boxes,
  ScanSearch,
  CalendarCheck,
  UserCheck,
  ChevronDown,
  ChevronRight,
  Settings,
  Sprout,
  X,
} from 'lucide-react';
import { NavSectionId } from '../../types/domain';
import { usePlatform } from '../../context/PlatformContext';

export interface NavItemConfig {
  id: NavSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'Mapping & Research' | 'Synthesis & Solutions' | 'Workspace';
  parentLabel?: string;
}

export const PROJECT_SOLUTION_ITEMS: NavItemConfig[] = [
  {
    id: 'solution-disease',
    label: 'Coconut Disease Detection',
    icon: ScanSearch,
    group: 'Synthesis & Solutions',
    parentLabel: 'Project Solutions',
  },
  {
    id: 'solution-harvest',
    label: 'Coconut Harvest Planner',
    icon: CalendarCheck,
    group: 'Synthesis & Solutions',
    parentLabel: 'Project Solutions',
  },
  {
    id: 'solution-climber',
    label: 'Coconut Climber Booking',
    icon: UserCheck,
    group: 'Synthesis & Solutions',
    parentLabel: 'Project Solutions',
  },
];

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, group: 'Mapping & Research' },
  { id: 'value-chain', label: 'Coconut Value Chain', icon: GitBranch, group: 'Mapping & Research' },
  { id: 'node-explorer', label: 'Node Explorer', icon: Layers, group: 'Mapping & Research' },
  { id: 'stakeholders', label: 'Stakeholders', icon: Users, group: 'Mapping & Research' },
  { id: 'evidence-library', label: 'Evidence Library', icon: BookOpen, group: 'Synthesis & Solutions' },
  { id: 'research-workspace', label: 'Research Workspace', icon: FlaskConical, group: 'Synthesis & Solutions' },
  { id: 'reports', label: 'Reports', icon: FileText, group: 'Synthesis & Solutions' },
  ...PROJECT_SOLUTION_ITEMS,
  { id: 'settings', label: 'Settings', icon: Settings, group: 'Workspace' },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activeNav, navigateTo, dataset } = usePlatform();
  const [solutionsOpen, setSolutionsOpen] = useState(true);

  const pendingEvidenceCount = dataset.claims.filter(
    (c) => c.verificationStatus === 'Pending Verification'
  ).length;

  const isSolutionActive = PROJECT_SOLUTION_ITEMS.some((item) => item.id === activeNav);

  const groups: Array<NavItemConfig['group']> = [
    'Mapping & Research',
    'Synthesis & Solutions',
    'Workspace',
  ];

  const renderNavList = () => (
    <div className="flex flex-col h-full bg-[#F5F4EF] border-r border-[#E2DFD7] w-64 select-none">
      {/* Brand / Platform Identity */}
      <div className="px-4 py-3.5 border-b border-[#E2DFD7] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-[6px] bg-[#1B4D3E] text-white flex items-center justify-center shrink-0">
            <Sprout className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[12.5px] font-semibold text-[#1A1D1B] leading-tight truncate">
              Coconut Value Chain
            </div>
            <div className="text-[11px] text-[#5B625D] leading-tight truncate">
              {dataset.settings.projectCode} · {dataset.settings.partnerOrganization}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1 text-[#5B625D] hover:text-[#1A1D1B] rounded"
          aria-label="Close navigation"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {groups.map((group) => {
          const items = NAV_ITEMS.filter((i) => i.group === group && !i.parentLabel);
          return (
            <div key={group}>
              <div className="px-2.5 mb-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#7C837E]">
                {group}
              </div>
              <div className="space-y-0.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        navigateTo(item.id);
                        onCloseMobile();
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[5px] text-[13px] transition-colors cursor-pointer text-left ${
                        isActive
                          ? 'bg-[#EAF2EE] text-[#1B4D3E] font-medium border border-[#C4D9CE]'
                          : 'text-[#3F4541] hover:bg-[#ECEAE2] hover:text-[#1A1D1B] border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[#1B4D3E]' : 'text-[#6A716C]'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.id === 'evidence-library' && pendingEvidenceCount > 0 && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#FDF6E7] text-[#8A5A00] border border-[#EAD6A4]">
                          {pendingEvidenceCount}
                        </span>
                      )}
                      {item.id === 'research-workspace' && (
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-[#C28A1A] shrink-0"
                          title="Research Engine Integration Pending"
                        />
                      )}
                    </button>
                  );
                })}

                {group === 'Synthesis & Solutions' && (
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() => setSolutionsOpen((v) => !v)}
                      aria-expanded={solutionsOpen}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-[5px] text-[13px] transition-colors cursor-pointer text-left ${
                        isSolutionActive
                          ? 'text-[#1B4D3E] font-medium bg-[#ECEAE2]/70 border border-[#DFDDD4]'
                          : 'text-[#3F4541] hover:bg-[#ECEAE2] hover:text-[#1A1D1B] border border-transparent'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Boxes
                          className={`w-4 h-4 shrink-0 ${
                            isSolutionActive ? 'text-[#1B4D3E]' : 'text-[#6A716C]'
                          }`}
                        />
                        <span className="truncate">Project Solutions</span>
                      </span>
                      {solutionsOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[#6A716C] shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[#6A716C] shrink-0" />
                      )}
                    </button>

                    {solutionsOpen && (
                      <div className="mt-1 ml-3 pl-2.5 border-l border-[#DEDAD0] space-y-0.5">
                        {PROJECT_SOLUTION_ITEMS.map((subItem) => {
                          const SubIcon = subItem.icon;
                          const subActive = activeNav === subItem.id;
                          return (
                            <button
                              key={subItem.id}
                              type="button"
                              onClick={() => {
                                navigateTo(subItem.id);
                                onCloseMobile();
                              }}
                              className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[5px] text-[12.5px] transition-colors cursor-pointer text-left ${
                                subActive
                                  ? 'bg-[#EAF2EE] text-[#1B4D3E] font-medium border border-[#C4D9CE]'
                                  : 'text-[#3F4541] hover:bg-[#ECEAE2] hover:text-[#1A1D1B] border border-transparent'
                              }`}
                            >
                              <SubIcon
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  subActive ? 'text-[#1B4D3E]' : 'text-[#6A716C]'
                                }`}
                              />
                              <span className="truncate">{subItem.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </nav>

      {/* Footer disclaimer */}
      <div className="px-3.5 py-3 border-t border-[#E2DFD7] bg-[#EFECE4]/60">
        <div className="text-[11px] font-medium text-[#1A1D1B]">Prototype Scope</div>
        <p className="text-[10.5px] text-[#5B625D] mt-0.5 leading-snug">
          Frontend workspace with localStorage persistence. Initial records are demonstration data pending field verification.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block shrink-0 no-print">{renderNavList()}</aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-[#1A1D1B]/30 no-print" onClick={onCloseMobile}>
          <div onClick={(e) => e.stopPropagation()} className="h-full">
            {renderNavList()}
          </div>
        </div>
      )}
    </>
  );
};
