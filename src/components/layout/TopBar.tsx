import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  Bell,
  ChevronRight,
  Menu,
  FolderKanban,
  User,
  CheckCheck,
  GitBranch,
  Users,
  BookOpen,
  FileText,
  Boxes,
  X,
} from 'lucide-react';
import { usePlatform } from '../../context/PlatformContext';
import { NAV_ITEMS, PROJECT_SOLUTION_ITEMS } from './Sidebar';
import { Badge } from '../ui/Badge';

interface TopBarProps {
  onOpenMobileNav: () => void;
}

interface SearchHit {
  id: string;
  kind: 'Node' | 'Stakeholder' | 'Document' | 'Claim' | 'Report' | 'Solution';
  title: string;
  subtitle: string;
  onSelect: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileNav }) => {
  const {
    dataset,
    activeNav,
    selectedNodeId,
    selectedReportSectionId,
    navigateTo,
    markNotificationRead,
    markAllNotificationsRead,
  } = usePlatform();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const unreadCount = dataset.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 30);
    } else {
      setSearchQuery('');
    }
  }, [searchOpen]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const activeNavConfig = NAV_ITEMS.find((i) => i.id === activeNav);
  const currentNavLabel = activeNavConfig?.parentLabel || activeNavConfig?.label || 'Overview';

  const breadcrumbDetail = useMemo(() => {
    if (activeNavConfig?.parentLabel) {
      return activeNavConfig.label;
    }
    if (activeNav === 'node-explorer' || activeNav === 'value-chain') {
      const node = dataset.nodes.find((n) => n.id === selectedNodeId);
      return node ? `${node.code} ${node.name}` : null;
    }
    if (activeNav === 'reports') {
      const sec = dataset.reportSections.find((s) => s.id === selectedReportSectionId);
      return sec ? `${sec.order}. ${sec.title}` : null;
    }
    return null;
  }, [activeNav, activeNavConfig, dataset.nodes, dataset.reportSections, selectedNodeId, selectedReportSectionId]);

  const searchResults = useMemo<SearchHit[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const hits: SearchHit[] = [];

    dataset.nodes.forEach((n) => {
      if (!q || n.name.toLowerCase().includes(q) || n.overview.toLowerCase().includes(q) || n.code.toLowerCase().includes(q)) {
        hits.push({
          id: n.id,
          kind: 'Node',
          title: `${n.code} · ${n.name}`,
          subtitle: n.researchStatus,
          onSelect: () => navigateTo('node-explorer', { nodeId: n.id }),
        });
      }
    });

    dataset.stakeholders.forEach((s) => {
      if (!q || s.name.toLowerCase().includes(q) || s.category.toLowerCase().includes(q) || s.location.toLowerCase().includes(q)) {
        hits.push({
          id: s.id,
          kind: 'Stakeholder',
          title: s.name,
          subtitle: `${s.category} · ${s.location}`,
          onSelect: () => navigateTo('stakeholders'),
        });
      }
    });

    dataset.documents.forEach((d) => {
      if (!q || d.title.toLowerCase().includes(q) || d.publisher.toLowerCase().includes(q)) {
        hits.push({
          id: d.id,
          kind: 'Document',
          title: d.title,
          subtitle: `${d.publisher} · ${d.processingStatus}`,
          onSelect: () => navigateTo('evidence-library'),
        });
      }
    });

    dataset.claims.forEach((c) => {
      if (!q || c.claim.toLowerCase().includes(q) || c.publisher.toLowerCase().includes(q)) {
        hits.push({
          id: c.id,
          kind: 'Claim',
          title: c.claim.slice(0, 90) + (c.claim.length > 90 ? '…' : ''),
          subtitle: `${c.verificationStatus} · ${c.publisher}`,
          onSelect: () => navigateTo('evidence-library'),
        });
      }
    });

    dataset.reportSections.forEach((r) => {
      if (!q || r.title.toLowerCase().includes(q) || r.content.toLowerCase().includes(q)) {
        hits.push({
          id: r.id,
          kind: 'Report',
          title: `${r.order}. ${r.title}`,
          subtitle: `ASIP B18 Section · ${r.status}`,
          onSelect: () => navigateTo('reports', { reportSectionId: r.id }),
        });
      }
    });

    PROJECT_SOLUTION_ITEMS.forEach((sol) => {
      if (
        !q ||
        sol.label.toLowerCase().includes(q) ||
        'project solutions'.includes(q)
      ) {
        hits.push({
          id: sol.id,
          kind: 'Solution',
          title: sol.label,
          subtitle: 'Project Solutions · Functional Prototype',
          onSelect: () => navigateTo(sol.id),
        });
      }
    });

    return hits.slice(0, q ? 18 : 10);
  }, [dataset, searchQuery, navigateTo]);

  const iconForKind = (kind: SearchHit['kind']) => {
    switch (kind) {
      case 'Node':
        return <GitBranch className="w-3.5 h-3.5 text-[#1B4D3E]" />;
      case 'Stakeholder':
        return <Users className="w-3.5 h-3.5 text-[#1E4E79]" />;
      case 'Document':
      case 'Claim':
        return <BookOpen className="w-3.5 h-3.5 text-[#8A5A00]" />;
      case 'Report':
        return <FileText className="w-3.5 h-3.5 text-[#5B625D]" />;
      case 'Solution':
        return <Boxes className="w-3.5 h-3.5 text-[#1B4D3E]" />;
    }
  };

  return (
    <>
      <header className="h-13 bg-white border-b border-[#E2DFD7] px-4 lg:px-6 flex items-center justify-between gap-3 shrink-0 no-print">
        {/* Left: Mobile toggle + Breadcrumbs */}
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="lg:hidden p-1.5 text-[#5B625D] hover:text-[#1A1D1B] hover:bg-[#F3F1EB] rounded"
            aria-label="Open menu"
          >
            <Menu className="w-4 h-4" />
          </button>

          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
            <button
              type="button"
              onClick={() => navigateTo('overview')}
              className="text-[#5B625D] hover:text-[#1A1D1B] font-medium cursor-pointer truncate"
            >
              {dataset.settings.projectCode}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-[#9EA49F] shrink-0" />
            <span className="text-[#1A1D1B] font-medium truncate">{currentNavLabel}</span>
            {breadcrumbDetail && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-[#9EA49F] shrink-0 hidden sm:inline" />
                <span className="text-[#5B625D] truncate hidden sm:inline">{breadcrumbDetail}</span>
              </>
            )}
          </nav>
        </div>

        {/* Right: Project indicator, Global Search, Notifications, Profile */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Current project indicator */}
          <div
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-[5px] bg-[#FAF9F6] border border-[#E2DFD7] text-[11.5px] text-[#3F4541]"
            title="Active research project scope"
          >
            <FolderKanban className="w-3.5 h-3.5 text-[#1B4D3E]" />
            <span className="font-medium">Coconut Value Chain</span>
            <span className="text-[#C5C0B5]">|</span>
            <span className="text-[#5B625D]">{dataset.settings.partnerOrganization}</span>
          </div>

          {/* Global search trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex items-center gap-2 h-8 px-2.5 rounded-[5px] bg-[#FAF9F6] border border-[#E2DFD7] hover:border-[#CEC9BE] text-xs text-[#5B625D] hover:text-[#1A1D1B] transition-colors cursor-pointer"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Search research...</span>
            <kbd className="hidden md:inline-block px-1.5 py-0.5 text-[10px] font-mono bg-white border border-[#E2DFD7] rounded text-[#7C837E]">
              Ctrl K
            </kbd>
          </button>

          {/* Notifications */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => {
                setNotifOpen((v) => !v);
                setProfileOpen(false);
              }}
              className="relative p-2 rounded-[5px] border border-transparent hover:bg-[#F3F1EB] text-[#5B625D] hover:text-[#1A1D1B] cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#1B4D3E]" />
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-1.5 w-80 bg-white border border-[#E2DFD7] rounded-md shadow-lg z-50">
                <div className="px-3.5 py-2.5 border-b border-[#E2DFD7] flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1A1D1B]">
                    Workspace Alerts ({unreadCount} unread)
                  </span>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-[11px] text-[#1B4D3E] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCheck className="w-3 h-3" />
                    Mark all read
                  </button>
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-[#F0EEE8]">
                  {dataset.notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        navigateTo(n.targetSection);
                        setNotifOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 hover:bg-[#FAF9F6] transition-colors cursor-pointer ${
                        !n.read ? 'bg-[#EAF2EE]/35' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-[#1A1D1B]">{n.title}</span>
                        <span className="text-[10px] text-[#7C837E] shrink-0">{n.timestamp}</span>
                      </div>
                      <p className="text-[11px] text-[#5B625D] mt-0.5 leading-snug">{n.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* User Profile */}
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setNotifOpen(false);
              }}
              className="flex items-center gap-2 h-8 pl-1.5 pr-2.5 rounded-[5px] border border-[#E2DFD7] hover:bg-[#F3F1EB] cursor-pointer"
            >
              <div className="w-5 h-5 rounded-full bg-[#1B4D3E] text-white flex items-center justify-center text-[10px] font-semibold">
                AS
              </div>
              <span className="hidden sm:inline text-xs font-medium text-[#1A1D1B] max-w-[120px] truncate">
                {dataset.settings.researcherName}
              </span>
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-1.5 w-64 bg-white border border-[#E2DFD7] rounded-md shadow-lg z-50 p-3">
                <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#E2DFD7]">
                  <div className="w-8 h-8 rounded-full bg-[#EAF2EE] border border-[#C4D9CE] text-[#1B4D3E] flex items-center justify-center">
                    <User className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#1A1D1B] truncate">
                      {dataset.settings.researcherName}
                    </div>
                    <div className="text-[11px] text-[#5B625D] truncate">
                      {dataset.settings.researcherRole}
                    </div>
                  </div>
                </div>
                <div className="pt-2 space-y-1 text-xs">
                  <div className="px-2 py-1 text-[11px] text-[#5B625D]">
                    Scope: <strong className="text-[#1A1D1B]">{dataset.settings.projectCode}</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('settings');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-2 py-1.5 rounded hover:bg-[#F3F1EB] text-[#1A1D1B] cursor-pointer"
                  >
                    Project Settings & Data Controls
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      navigateTo('reports');
                      setProfileOpen(false);
                    }}
                    className="w-full text-left px-2 py-1.5 rounded hover:bg-[#F3F1EB] text-[#1A1D1B] cursor-pointer"
                  >
                    Open ASIP B18 Report Editor
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Global Search Overlay */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#1A1D1B]/35 flex items-start justify-center pt-16 px-4 no-print"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-white border border-[#E2DFD7] rounded-lg shadow-xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-3.5 py-2.5 border-b border-[#E2DFD7]">
              <Search className="w-4 h-4 text-[#5B625D]" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search value-chain nodes, stakeholders, evidence, report sections..."
                className="flex-1 text-[13px] text-[#1A1D1B] placeholder:text-[#8E948F] outline-none bg-transparent"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="p-1 text-[#7C837E] hover:text-[#1A1D1B] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-96 overflow-y-auto divide-y divide-[#F3F1EB]">
              {searchResults.length === 0 ? (
                <div className="px-4 py-8 text-center text-xs text-[#5B625D]">
                  No matching records found for "{searchQuery}".
                </div>
              ) : (
                searchResults.map((hit) => (
                  <button
                    key={`${hit.kind}-${hit.id}`}
                    type="button"
                    onClick={() => {
                      hit.onSelect();
                      setSearchOpen(false);
                    }}
                    className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#FAF9F6] text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {iconForKind(hit.kind)}
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-[#1A1D1B] truncate">{hit.title}</div>
                        <div className="text-[11px] text-[#5B625D] truncate">{hit.subtitle}</div>
                      </div>
                    </div>
                    <Badge tone="neutral">{hit.kind}</Badge>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
