import React from 'react';
import {
  GitBranch,
  Users,
  AlertCircle,
  BookOpen,
  CheckCircle2,
  FileText,
  ArrowRight,
  Clock,
  FlaskConical,
  ShieldAlert,
  ChevronRight,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Badge, DemoBadge, toneForResearchStatus } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Button } from '../components/ui/Button';

const WORKFLOW_STEPS = [
  'Crop Selection',
  'Value Chain Mapping',
  'Node Research',
  'AI Document Analysis',
  'Problem Discovery',
  'Stakeholder Analysis',
  'Evidence Verification',
  'Report Generation',
];

export const OverviewPage: React.FC = () => {
  const { dataset, navigateTo } = usePlatform();
  const showDemo = dataset.settings.showDemoBadges;

  const avgCompletion =
    dataset.nodes.length > 0
      ? Math.round(
          dataset.nodes.reduce((acc, n) => acc + n.completionPercent, 0) / dataset.nodes.length
        )
      : 0;

  const reviewedSections = dataset.reportSections.filter((s) => s.status === 'Reviewed').length;
  const pendingClaims = dataset.claims.filter(
    (c) => c.verificationStatus === 'Pending Verification' || c.verificationStatus === 'Insufficient Evidence'
  );
  const verifiedClaimsCount = dataset.claims.filter((c) => c.verificationStatus === 'Verified').length;

  const recentNodes = [...dataset.nodes]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 5);

  const recentProblems = [...dataset.problems]
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, 4);

  const nodeNameById = (id: string) =>
    dataset.nodes.find((n) => n.id === id)?.name || id;

  const kpis = [
    {
      label: 'Total Value-Chain Nodes',
      value: dataset.nodes.length,
      sub: `${dataset.nodes.filter((n) => n.researchStatus === 'Verified').length} verified`,
      icon: GitBranch,
      onClick: () => navigateTo('value-chain'),
    },
    {
      label: 'Stakeholders Documented',
      value: dataset.stakeholders.length,
      sub: `${dataset.stakeholders.filter((s) => s.validationStatus === 'Field Validated').length} field validated`,
      icon: Users,
      onClick: () => navigateTo('stakeholders'),
    },
    {
      label: 'Problems Identified',
      value: dataset.problems.length,
      sub: `${dataset.problems.filter((p) => p.validationStatus === 'Proposed Concept (Unverified)').length} pending AI review`,
      icon: AlertCircle,
      onClick: () => navigateTo('research-workspace'),
    },
    {
      label: 'Evidence Documents',
      value: dataset.documents.length,
      sub: `${verifiedClaimsCount}/${dataset.claims.length} claims verified`,
      icon: BookOpen,
      onClick: () => navigateTo('evidence-library'),
    },
    {
      label: 'Research Completion',
      value: `${avgCompletion}%`,
      sub: 'Mean node progress (demo)',
      icon: CheckCircle2,
      onClick: () => navigateTo('node-explorer'),
    },
    {
      label: 'ASIP B18 Report Sections',
      value: `${reviewedSections}/${dataset.reportSections.length}`,
      sub: `${dataset.reportSections.length - reviewedSections} draft sections`,
      icon: FileText,
      onClick: () => navigateTo('reports'),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Overview"
        subtitle={`ASIP B18 Agricultural Value Chain Research Platform · Active Crop: ${dataset.settings.activeCrop || 'Coconut'} · SELCO Foundation Collaboration`}
        showDemoTag
        demoLabel="DEMONSTRATION DATA"
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => navigateTo('value-chain')}>
              <GitBranch className="w-3.5 h-3.5 text-[#1B4D3E]" />
              Open Process Map
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigateTo('reports')}>
              <FileText className="w-3.5 h-3.5" />
              ASIP B18 Report
            </Button>
          </>
        }
      />

      {/* Explicit demonstration notice */}
      <div className="bg-[#FDF9EE] border border-[#E6DCB8] rounded-md px-4 py-2.5 flex items-start sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-2.5 text-xs text-[#6B5010]">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#8A5A00]" />
          <span>
            <strong>Demonstration Dataset Active:</strong> All counts, stage mappings, stakeholder profiles, and problem concepts below are realistic sample placeholders pending primary field research and source verification.
          </span>
        </div>
        <button
          type="button"
          onClick={() => navigateTo('research-workspace')}
          className="text-xs font-medium text-[#1B4D3E] hover:underline shrink-0 cursor-pointer"
        >
          Engine Status
        </button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="bg-white border border-[#E2DFD7] hover:border-[#1B4D3E]/50 rounded-md p-3.5 text-left transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <Icon className="w-4 h-4 text-[#1B4D3E]" />
                <DemoBadge label="DEMO" show={showDemo} />
              </div>
              <div className="text-2xl font-semibold font-mono text-[#1A1D1B] tracking-tight">
                {kpi.value}
              </div>
              <div className="text-xs font-medium text-[#1A1D1B] mt-1 group-hover:text-[#1B4D3E]">
                {kpi.label}
              </div>
              <div className="text-[11px] text-[#5B625D] mt-0.5">{kpi.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Research Workflow Pipeline */}
      <div className="bg-white border border-[#E2DFD7] rounded-md p-4">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-[13px] font-semibold text-[#1A1D1B]">
              Research & Livelihood Innovation Workflow
            </h2>
            <p className="text-xs text-[#5B625D]">
              End-to-end ASIP B18 progression from coconut value-chain mapping to field benchmarking
            </p>
          </div>
          <DemoBadge label="DEMO PROGRESS" show={showDemo} />
        </div>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {WORKFLOW_STEPS.map((step, idx) => {
            const isEarly = idx < 4;
            return (
              <React.Fragment key={step}>
                <div
                  className={`px-2.5 py-1.5 rounded border text-[11px] whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    isEarly
                      ? 'bg-[#EAF2EE] border-[#C4D9CE] text-[#1B4D3E] font-medium'
                      : 'bg-[#FAF9F6] border-[#E2DFD7] text-[#5B625D]'
                  }`}
                >
                  <span className="font-mono text-[10px] opacity-75">{idx + 1}.</span>
                  <span>{step}</span>
                </div>
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <ChevronRight className="w-3.5 h-3.5 text-[#B9B4A8] shrink-0" />
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Main Two-Column Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Coconut Research Progress by Stage */}
        <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-md p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-[13px] font-semibold text-[#1A1D1B]">
                Coconut Value-Chain Research Progress
              </h2>
              <p className="text-xs text-[#5B625D]">
                Stage-by-stage completion across the {dataset.nodes.length} mapped stages (demonstration values)
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigateTo('node-explorer')}>
              Node Explorer <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          <div className="space-y-2.5 flex-1">
            {dataset.nodes.map((node) => (
              <div
                key={node.id}
                onClick={() => navigateTo('node-explorer', { nodeId: node.id })}
                className="flex items-center gap-3 px-2.5 py-2 rounded hover:bg-[#FAF9F6] border border-transparent hover:border-[#E2DFD7] cursor-pointer transition-colors"
              >
                <span className="font-mono text-[11px] text-[#5B625D] w-11 shrink-0">
                  {node.code}
                </span>
                <div className="w-36 shrink-0 text-xs font-medium text-[#1A1D1B] truncate">
                  {node.name}
                </div>
                <div className="flex-1 min-w-[100px]">
                  <ProgressBar value={node.completionPercent} />
                </div>
                <span className="font-mono text-[11px] text-[#1A1D1B] w-9 text-right shrink-0">
                  {node.completionPercent}%
                </span>
                <div className="hidden sm:block shrink-0">
                  <Badge tone={toneForResearchStatus(node.researchStatus)}>
                    {node.researchStatus}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column: Quick Access & Pending Verifications */}
        <div className="lg:col-span-5 space-y-5">
          {/* Quick Access */}
          <div className="bg-white border border-[#E2DFD7] rounded-md p-4">
            <h2 className="text-[13px] font-semibold text-[#1A1D1B] mb-3">Quick Access</h2>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => navigateTo('value-chain')}
                className="p-2.5 rounded border border-[#E2DFD7] hover:border-[#1B4D3E] hover:bg-[#EAF2EE]/40 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[#1A1D1B]">
                  <GitBranch className="w-3.5 h-3.5 text-[#1B4D3E]" />
                  Value Chain Map
                </div>
                <div className="text-[11px] text-[#5B625D] mt-0.5">Interactive process flow</div>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('evidence-library')}
                className="p-2.5 rounded border border-[#E2DFD7] hover:border-[#1B4D3E] hover:bg-[#EAF2EE]/40 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[#1A1D1B]">
                  <BookOpen className="w-3.5 h-3.5 text-[#8A5A00]" />
                  Evidence Library
                </div>
                <div className="text-[11px] text-[#5B625D] mt-0.5">Documents & claims</div>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('research-workspace')}
                className="p-2.5 rounded border border-[#E2DFD7] hover:border-[#1B4D3E] hover:bg-[#EAF2EE]/40 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[#1A1D1B]">
                  <FlaskConical className="w-3.5 h-3.5 text-[#8A5A00]" />
                  Research Workspace
                </div>
                <div className="text-[11px] text-[#5B625D] mt-0.5">Engine placeholder</div>
              </button>
              <button
                type="button"
                onClick={() => navigateTo('reports')}
                className="p-2.5 rounded border border-[#E2DFD7] hover:border-[#1B4D3E] hover:bg-[#EAF2EE]/40 text-left cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[#1A1D1B]">
                  <FileText className="w-3.5 h-3.5 text-[#1B4D3E]" />
                  ASIP B18 Report
                </div>
                <div className="text-[11px] text-[#5B625D] mt-0.5">10-section synthesis</div>
              </button>
            </div>
          </div>

          {/* Pending Evidence Verification */}
          <div className="bg-white border border-[#E2DFD7] rounded-md p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[13px] font-semibold text-[#1A1D1B]">
                Pending Evidence Verification
              </h2>
              <Button variant="ghost" size="sm" onClick={() => navigateTo('evidence-library')}>
                Review All <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </div>
            <div className="space-y-2">
              {pendingClaims.slice(0, 4).map((claim) => (
                <button
                  key={claim.id}
                  type="button"
                  onClick={() => navigateTo('evidence-library')}
                  className="w-full text-left p-2.5 rounded border border-[#E2DFD7] hover:bg-[#FAF9F6] cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge tone={toneForResearchStatus(claim.verificationStatus)}>
                      {claim.verificationStatus}
                    </Badge>
                    <span className="text-[11px] font-mono text-[#5B625D]">
                      Page: {claim.pageNumber}
                    </span>
                  </div>
                  <p className="text-xs text-[#1A1D1B] line-clamp-2">{claim.claim}</p>
                  <p className="text-[11px] text-[#5B625D] mt-1 truncate">
                    Source: {claim.publisher}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Row: Recently Updated Nodes + Recently Identified Problems */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recently Updated Nodes */}
        <div className="bg-white border border-[#E2DFD7] rounded-md p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[13px] font-semibold text-[#1A1D1B]">Recently Updated Nodes</h2>
            <DemoBadge label="DEMO" show={showDemo} />
          </div>
          <div className="divide-y divide-[#F0EEE8]">
            {recentNodes.map((node) => (
              <div
                key={node.id}
                onClick={() => navigateTo('value-chain', { nodeId: node.id })}
                className="py-2.5 flex items-center justify-between gap-3 hover:bg-[#FAF9F6] px-2 rounded cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium text-[#1A1D1B] truncate">
                    <span className="font-mono text-[#5B625D] mr-1.5">{node.code}</span>
                    {node.name}
                  </div>
                  <div className="text-[11px] text-[#5B625D] truncate mt-0.5">
                    {node.challenges[0] || node.overview}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[11px] text-[#7C837E] flex items-center gap-1 font-mono">
                    <Clock className="w-3 h-3" />
                    {node.updatedAt}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recently Identified Problems (Research Findings Summary) */}
        <div className="bg-white border border-[#E2DFD7] rounded-md p-4">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-[13px] font-semibold text-[#1A1D1B]">
              Research Problem Hypotheses (Pending AI Analysis)
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigateTo('research-workspace')}>
              AI Research <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
          <div className="divide-y divide-[#F0EEE8]">
            {recentProblems.map((prob) => (
              <div
                key={prob.id}
                onClick={() => navigateTo('research-workspace')}
                className="py-2.5 flex items-start justify-between gap-3 hover:bg-[#FAF9F6] px-2 rounded cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-medium text-[#1A1D1B]">{prob.title}</span>
                    <Badge tone={toneForResearchStatus(prob.severity)}>{prob.severity}</Badge>
                  </div>
                  <div className="text-[11px] text-[#5B625D] mt-0.5">
                    Node: {prob.nodeIds.map(nodeNameById).join(', ')} · Affected: {prob.affectedStakeholderCategory}
                  </div>
                </div>
                <Badge tone={toneForResearchStatus(prob.validationStatus)}>
                  {prob.validationStatus === 'Proposed Concept (Unverified)' ? 'Unverified' : prob.validationStatus}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
