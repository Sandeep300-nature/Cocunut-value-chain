import React, { useState, useRef } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  Table2,
  LayoutList,
  Zap,
  Users,
  AlertCircle,
  BookOpen,
  Wrench,
  Layers,
  Info,
  Maximize2,
  ExternalLink,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { NodeResearchStatus, ValueChainNode } from '../types/domain';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge, DemoBadge, toneForResearchStatus } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Modal } from '../components/ui/Modal';
import { SlideOver } from '../components/ui/SlideOver';

type ViewMode = 'map' | 'table' | 'detailed';

const STATUS_OPTIONS: NodeResearchStatus[] = [
  'Not Started',
  'Initial Mapping (Unverified)',
  'In Research',
  'Pending Verification',
  'Verified',
];

interface NodeFormState {
  name: string;
  code: string;
  order: number;
  overview: string;
  activitiesText: string;
  inputsText: string;
  outputsText: string;
  existingPracticesText: string;
  existingTechnologiesText: string;
  challengesText: string;
  energyRequirements: string;
  researchStatus: NodeResearchStatus;
  completionPercent: number;
}

const splitLines = (txt: string) =>
  txt
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

export const ValueChainPage: React.FC = () => {
  const {
    dataset,
    selectedNodeId,
    setSelectedNodeId,
    addNode,
    updateNode,
    deleteNode,
    reorderNode,
    navigateTo,
    notify,
  } = usePlatform();

  const [viewMode, setViewMode] = useState<ViewMode>('map');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerExpanded, setDrawerExpanded] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingNode, setEditingNode] = useState<ValueChainNode | null>(null);
  const [deleteConfirmNode, setDeleteConfirmNode] = useState<ValueChainNode | null>(null);

  const mapScrollRef = useRef<HTMLDivElement>(null);

  const sortedNodes = [...dataset.nodes].sort((a, b) => a.order - b.order);
  const selectedNode =
    sortedNodes.find((n) => n.id === selectedNodeId) || sortedNodes[0] || null;

  const [form, setForm] = useState<NodeFormState>({
    name: '',
    code: '',
    order: sortedNodes.length + 1,
    overview: '',
    activitiesText: '',
    inputsText: '',
    outputsText: '',
    existingPracticesText: '',
    existingTechnologiesText: '',
    challengesText: '',
    energyRequirements: '',
    researchStatus: 'Initial Mapping (Unverified)',
    completionPercent: 10,
  });

  const openAddModal = () => {
    setEditingNode(null);
    setForm({
      name: '',
      code: `VC-${String(sortedNodes.length + 1).padStart(2, '0')}`,
      order: sortedNodes.length + 1,
      overview: '',
      activitiesText: '',
      inputsText: '',
      outputsText: '',
      existingPracticesText: '',
      existingTechnologiesText: '',
      challengesText: '',
      energyRequirements: '',
      researchStatus: 'Initial Mapping (Unverified)',
      completionPercent: 10,
    });
    setModalOpen(true);
  };

  const openEditModal = (node: ValueChainNode) => {
    setEditingNode(node);
    setForm({
      name: node.name,
      code: node.code,
      order: node.order,
      overview: node.overview,
      activitiesText: node.activities.join('\n'),
      inputsText: node.inputs.join('\n'),
      outputsText: node.outputs.join('\n'),
      existingPracticesText: node.existingPractices.join('\n'),
      existingTechnologiesText: node.existingTechnologies.join('\n'),
      challengesText: node.challenges.join('\n'),
      energyRequirements: node.energyRequirements,
      researchStatus: node.researchStatus,
      completionPercent: node.completionPercent,
    });
    setModalOpen(true);
  };

  const handleSaveNode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      notify('Node name is required', 'Please enter a stage name.', 'warning');
      return;
    }

    const payload = {
      name: form.name.trim(),
      code: form.code.trim() || `VC-${String(form.order).padStart(2, '0')}`,
      order: Number(form.order) || sortedNodes.length + 1,
      overview: form.overview.trim(),
      activities: splitLines(form.activitiesText),
      inputs: splitLines(form.inputsText),
      outputs: splitLines(form.outputsText),
      existingPractices: splitLines(form.existingPracticesText),
      existingTechnologies: splitLines(form.existingTechnologiesText),
      challenges: splitLines(form.challengesText),
      energyRequirements: form.energyRequirements.trim(),
      researchStatus: form.researchStatus,
      completionPercent: Number(form.completionPercent) || 0,
      isInitialDraft: form.researchStatus !== 'Verified',
      isDemoData: editingNode ? editingNode.isDemoData : false,
    };

    if (editingNode) {
      updateNode(editingNode.id, payload);
    } else {
      addNode(payload);
    }
    setModalOpen(false);
  };

  const scrollMap = (dir: 'left' | 'right') => {
    if (!mapScrollRef.current) return;
    mapScrollRef.current.scrollBy({
      left: dir === 'left' ? -320 : 320,
      behavior: 'smooth',
    });
  };

  const getNodeLinks = (nodeId: string) => {
    const stakeholders = dataset.stakeholders.filter((s) => s.nodeIds.includes(nodeId));
    const problems = dataset.problems.filter((p) => p.nodeIds.includes(nodeId));
    const claims = dataset.claims.filter((c) => c.nodeIds.includes(nodeId));
    const docs = dataset.documents.filter((d) => d.nodeIds.includes(nodeId));
    return { stakeholders, problems, claims, docs };
  };

  const renderNodeInspectorBody = (node: ValueChainNode) => {
    const { stakeholders, problems, claims, docs } = getNodeLinks(node.id);

    return (
      <div className="space-y-5">
        {/* Summary & Status Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-[#E2DFD7]">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#EAF2EE] text-[#1B4D3E] border border-[#C4D9CE] font-medium">
                {node.code} · Stage {node.order}
              </span>
              <Badge tone={toneForResearchStatus(node.researchStatus)}>
                {node.researchStatus}
              </Badge>
              {node.isDemoData && (
                <DemoBadge label="DEMO STAGE" show={dataset.settings.showDemoBadges} />
              )}
            </div>
            <h3 className="text-base font-semibold text-[#1A1D1B] mt-2">{node.name}</h3>
            <p className="text-[13px] text-[#3F4541] mt-1 leading-relaxed">{node.overview}</p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigateTo('node-explorer', { nodeId: node.id })}
            >
              <Layers className="w-3.5 h-3.5 text-[#1B4D3E]" />
              Open in Node Explorer
            </Button>
            <Button variant="secondary" size="sm" onClick={() => openEditModal(node)}>
              <Edit3 className="w-3.5 h-3.5" />
              Edit
            </Button>
          </div>
        </div>

        {/* Progress & Quick Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded p-2.5">
            <div className="text-[11px] text-[#5B625D]">Research Completion</div>
            <div className="mt-1.5">
              <ProgressBar value={node.completionPercent} showValue />
            </div>
          </div>
          <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded p-2.5">
            <div className="text-[11px] text-[#5B625D]">Linked Stakeholders</div>
            <div className="text-base font-mono font-semibold text-[#1A1D1B] mt-0.5">
              {stakeholders.length}
            </div>
          </div>
          <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded p-2.5">
            <div className="text-[11px] text-[#5B625D]">Logged Problems</div>
            <div className="text-base font-mono font-semibold text-[#1A1D1B] mt-0.5">
              {problems.length}
            </div>
          </div>
          <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded p-2.5">
            <div className="text-[11px] text-[#5B625D]">Evidence Refs</div>
            <div className="text-base font-mono font-semibold text-[#1A1D1B] mt-0.5">
              {claims.length + docs.length}
            </div>
          </div>
        </div>

        {/* Inputs -> Outputs & Activities */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="border border-[#E2DFD7] rounded-md p-3.5 bg-white">
            <div className="text-xs font-semibold text-[#1A1D1B] mb-2">Activities Performed</div>
            {node.activities.length === 0 ? (
              <p className="text-xs text-[#7C837E]">No activities recorded.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#3F4541] list-disc pl-4">
                {node.activities.map((a, idx) => (
                  <li key={idx}>{a}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-[#E2DFD7] rounded-md p-3.5 bg-white">
            <div className="text-xs font-semibold text-[#1A1D1B] mb-2">Stage Inputs</div>
            {node.inputs.length === 0 ? (
              <p className="text-xs text-[#7C837E]">No inputs specified.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#3F4541] list-disc pl-4">
                {node.inputs.map((inp, idx) => (
                  <li key={idx}>{inp}</li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-[#E2DFD7] rounded-md p-3.5 bg-white">
            <div className="text-xs font-semibold text-[#1A1D1B] mb-2">Stage Outputs</div>
            {node.outputs.length === 0 ? (
              <p className="text-xs text-[#7C837E]">No outputs specified.</p>
            ) : (
              <ul className="space-y-1.5 text-xs text-[#3F4541] list-disc pl-4">
                {node.outputs.map((out, idx) => (
                  <li key={idx}>{out}</li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Stakeholders, Technologies, Energy */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-[#E2DFD7] rounded-md p-3.5 bg-white">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1D1B]">
                <Users className="w-3.5 h-3.5 text-[#1B4D3E]" />
                Stakeholders Involved
              </div>
              <button
                type="button"
                onClick={() => navigateTo('stakeholders')}
                className="text-[11px] text-[#1B4D3E] hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                Directory <ExternalLink className="w-3 h-3" />
              </button>
            </div>
            {stakeholders.length === 0 ? (
              <p className="text-xs text-[#7C837E]">No stakeholders linked to this node yet.</p>
            ) : (
              <div className="space-y-1.5">
                {stakeholders.map((s) => (
                  <div
                    key={s.id}
                    className="flex items-center justify-between gap-2 text-xs px-2.5 py-1.5 rounded bg-[#FAF9F6] border border-[#E2DFD7]"
                  >
                    <span className="font-medium text-[#1A1D1B] truncate">{s.name}</span>
                    <Badge tone="neutral">{s.category}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-4">
            <div className="border border-[#E2DFD7] rounded-md p-3.5 bg-white">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1D1B] mb-2">
                <Wrench className="w-3.5 h-3.5 text-[#1B4D3E]" />
                Existing Technologies
              </div>
              {node.existingTechnologies.length === 0 ? (
                <p className="text-xs text-[#7C837E]">None documented yet.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {node.existingTechnologies.map((tech, idx) => (
                    <Badge key={idx} tone="slate">
                      {tech}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="border border-[#E2DFD7] rounded-md p-3.5 bg-white">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1D1B] mb-1.5">
                <Zap className="w-3.5 h-3.5 text-[#8A5A00]" />
                Energy Requirements (SELCO Focus)
              </div>
              <p className="text-xs text-[#3F4541] leading-relaxed">
                {node.energyRequirements || 'Not yet assessed.'}
              </p>
            </div>
          </div>
        </div>

        {/* Challenges & Evidence References */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="border border-[#E2DFD7] rounded-md p-3.5 bg-white">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1D1B]">
                <AlertCircle className="w-3.5 h-3.5 text-[#9E2A2B]" />
                Challenges & Problem Hypotheses
              </div>
              <button
                type="button"
                onClick={() => navigateTo('research-workspace')}
                className="text-[11px] text-[#1B4D3E] hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                Research Workspace <ExternalLink className="w-3 h-3" />
              </button>
            </div>
            <ul className="space-y-1.5 text-xs text-[#3F4541] list-disc pl-4">
              {node.challenges.map((ch, idx) => (
                <li key={idx}>{ch}</li>
              ))}
            </ul>
            {problems.length > 0 && (
              <div className="mt-3 pt-2.5 border-t border-[#F0EEE8] space-y-1.5">
                <div className="text-[11px] font-medium text-[#5B625D]">
                  Associated Research Problem Records (Legacy / Pending AI Review):
                </div>
                {problems.map((p) => (
                  <div
                    key={p.id}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-[#FDF9F8] border border-[#ECC7C5] text-xs"
                  >
                    <span className="font-medium text-[#1A1D1B] truncate">{p.title}</span>
                    <Badge tone={toneForResearchStatus(p.severity)}>{p.severity}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="border border-[#E2DFD7] rounded-md p-3.5 bg-white">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1D1B]">
                <BookOpen className="w-3.5 h-3.5 text-[#8A5A00]" />
                Evidence References
              </div>
              <button
                type="button"
                onClick={() => navigateTo('evidence-library')}
                className="text-[11px] text-[#1B4D3E] hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                Evidence Library <ExternalLink className="w-3 h-3" />
              </button>
            </div>
            {claims.length === 0 && docs.length === 0 ? (
              <p className="text-xs text-[#7C837E]">
                No evidence documents or claims linked to this stage yet.
              </p>
            ) : (
              <div className="space-y-2">
                {claims.map((c) => (
                  <div
                    key={c.id}
                    className="p-2 rounded bg-[#FAF9F6] border border-[#E2DFD7] text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <Badge tone={toneForResearchStatus(c.verificationStatus)}>
                        {c.verificationStatus}
                      </Badge>
                      <span className="font-mono text-[10px] text-[#5B625D]">p. {c.pageNumber}</span>
                    </div>
                    <p className="text-[#1A1D1B]">{c.claim}</p>
                  </div>
                ))}
                {docs.map((d) => (
                  <div
                    key={d.id}
                    className="px-2.5 py-1.5 rounded bg-[#FAF9F6] border border-[#E2DFD7] text-xs flex items-center justify-between gap-2"
                  >
                    <span className="truncate font-medium text-[#1A1D1B]">{d.title}</span>
                    <Badge tone="neutral">PDF</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Coconut Value Chain"
        subtitle="Interactive end-to-end process map. Initial stages are provisional starting points and can be edited, reordered, or expanded."
        showDemoTag
        demoLabel="PROVISIONAL MAPPING · DEMO"
        actions={
          <>
            {/* View Switcher */}
            <div className="inline-flex rounded-[6px] border border-[#E2DFD7] bg-[#F3F1EB] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('map')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[4px] cursor-pointer ${
                  viewMode === 'map'
                    ? 'bg-white text-[#1B4D3E] shadow-xs'
                    : 'text-[#5B625D] hover:text-[#1A1D1B]'
                }`}
              >
                <GitBranch className="w-3.5 h-3.5" />
                Process Map
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[4px] cursor-pointer ${
                  viewMode === 'table'
                    ? 'bg-white text-[#1B4D3E] shadow-xs'
                    : 'text-[#5B625D] hover:text-[#1A1D1B]'
                }`}
              >
                <Table2 className="w-3.5 h-3.5" />
                Table View
              </button>
              <button
                type="button"
                onClick={() => setViewMode('detailed')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-[4px] cursor-pointer ${
                  viewMode === 'detailed'
                    ? 'bg-white text-[#1B4D3E] shadow-xs'
                    : 'text-[#5B625D] hover:text-[#1A1D1B]'
                }`}
              >
                <LayoutList className="w-3.5 h-3.5" />
                Detailed View
              </button>
            </div>

            <Button variant="primary" size="sm" onClick={openAddModal}>
              <Plus className="w-3.5 h-3.5" />
              Add Stage Node
            </Button>
          </>
        }
      />

      {/* Mapping caution */}
      <div className="bg-white border border-[#E2DFD7] rounded-md px-3.5 py-2 flex items-center justify-between gap-3 text-xs text-[#5B625D]">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-[#1B4D3E] shrink-0" />
          <span>
            Click any stage node to inspect inputs, outputs, stakeholders, technologies, energy loads, challenges, and evidence references. Do not assume initial stages are exhaustive or field-verified.
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#1A1D1B] shrink-0">
          {sortedNodes.length} Stages
        </span>
      </div>

      {/* VIEW 1: VISUAL PROCESS MAP */}
      {viewMode === 'map' && (
        <div className="space-y-5">
          <div className="bg-white border border-[#E2DFD7] rounded-md p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2 text-xs text-[#5B625D]">
                <span className="font-medium text-[#1A1D1B]">Horizontal Value-Chain Flow</span>
                <span>·</span>
                <span>Select a node to inspect or reorder</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Button variant="secondary" size="sm" onClick={() => scrollMap('left')}>
                  <ChevronLeft className="w-3.5 h-3.5" />
                </Button>
                <Button variant="secondary" size="sm" onClick={() => scrollMap('right')}>
                  <ChevronRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Connected Horizontal Process Map Canvas */}
            <div
              ref={mapScrollRef}
              className="overflow-x-auto pb-3 pt-1"
              style={{
                backgroundImage:
                  'radial-gradient(#DDD9CE 1px, transparent 1px)',
                backgroundSize: '18px 18px',
              }}
            >
              <div className="inline-flex items-stretch gap-0 px-3 py-4 min-w-max">
                {sortedNodes.map((node, index) => {
                  const isSelected = selectedNode?.id === node.id;
                  const links = getNodeLinks(node.id);
                  return (
                    <React.Fragment key={node.id}>
                      <div
                        onClick={() => setSelectedNodeId(node.id)}
                        className={`w-60 shrink-0 rounded-md border p-3.5 transition-all cursor-pointer flex flex-col justify-between bg-white ${
                          isSelected
                            ? 'border-[#1B4D3E] ring-2 ring-[#1B4D3E]/15 shadow-sm'
                            : 'border-[#E2DFD7] hover:border-[#1B4D3E]/55'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="font-mono text-[11px] font-semibold text-[#1B4D3E] bg-[#EAF2EE] border border-[#C4D9CE] px-1.5 py-0.5 rounded">
                              {node.code}
                            </span>
                            <Badge tone={toneForResearchStatus(node.researchStatus)}>
                              {node.researchStatus === 'Initial Mapping (Unverified)'
                                ? 'Unverified'
                                : node.researchStatus}
                            </Badge>
                          </div>

                          <h3 className="text-[13.5px] font-semibold text-[#1A1D1B] leading-snug">
                            {node.order}. {node.name}
                          </h3>

                          <p className="text-[11.5px] text-[#5B625D] mt-1.5 line-clamp-2 leading-relaxed">
                            {node.overview}
                          </p>

                          {/* Mini IO preview */}
                          <div className="mt-2.5 pt-2 border-t border-[#F0EEE8] space-y-1 text-[11px]">
                            <div className="flex items-start gap-1 text-[#5B625D]">
                              <span className="font-medium text-[#1A1D1B] shrink-0">In:</span>
                              <span className="truncate">{node.inputs[0] || '—'}</span>
                            </div>
                            <div className="flex items-start gap-1 text-[#5B625D]">
                              <span className="font-medium text-[#1A1D1B] shrink-0">Out:</span>
                              <span className="truncate">{node.outputs[0] || '—'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-3 pt-2.5 border-t border-[#F0EEE8] space-y-2">
                          <div className="flex items-center justify-between text-[11px] text-[#5B625D]">
                            <span className="flex items-center gap-1" title="Linked problems">
                              <AlertCircle className="w-3 h-3 text-[#9E2A2B]" />
                              {links.problems.length}
                            </span>
                            <span className="flex items-center gap-1" title="Stakeholders">
                              <Users className="w-3 h-3 text-[#1E4E79]" />
                              {links.stakeholders.length}
                            </span>
                            <span className="flex items-center gap-1" title="Evidence claims & docs">
                              <BookOpen className="w-3 h-3 text-[#8A5A00]" />
                              {links.claims.length + links.docs.length}
                            </span>
                            <span className="font-mono text-[#1A1D1B]">{node.completionPercent}%</span>
                          </div>
                          <ProgressBar value={node.completionPercent} />
                          <div className="flex items-center justify-between pt-1">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  reorderNode(node.id, 'left');
                                }}
                                className="p-1 rounded hover:bg-[#F3F1EB] text-[#5B625D] disabled:opacity-30 cursor-pointer"
                                title="Move earlier"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={index === sortedNodes.length - 1}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  reorderNode(node.id, 'right');
                                }}
                                className="p-1 rounded hover:bg-[#F3F1EB] text-[#5B625D] disabled:opacity-30 cursor-pointer"
                                title="Move later"
                              >
                                <ChevronRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedNodeId(node.id);
                                  setDrawerOpen(true);
                                }}
                                className="p-1 rounded hover:bg-[#F3F1EB] text-[#5B625D] hover:text-[#1B4D3E] cursor-pointer"
                                title="Open side panel"
                              >
                                <Maximize2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openEditModal(node);
                                }}
                                className="p-1 rounded hover:bg-[#F3F1EB] text-[#5B625D] hover:text-[#1A1D1B] cursor-pointer"
                                title="Edit stage"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeleteConfirmNode(node);
                                }}
                                className="p-1 rounded hover:bg-[#FDF0EF] text-[#5B625D] hover:text-[#9E2A2B] cursor-pointer"
                                title="Delete stage"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Directional Connector */}
                      {index < sortedNodes.length - 1 && (
                        <div className="flex items-center justify-center px-1.5 shrink-0">
                          <div className="flex items-center text-[#9EA49F]">
                            <div className="w-5 h-[1.5px] bg-[#C9C4B8]" />
                            <ArrowRight className="w-3.5 h-3.5 -ml-1 text-[#1B4D3E]" />
                          </div>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Selected Node Detail Inspector */}
          {selectedNode && (
            <div className="bg-white border border-[#E2DFD7] rounded-md p-5">
              {renderNodeInspectorBody(selectedNode)}
            </div>
          )}
        </div>
      )}

      {/* VIEW 2: TABLE VIEW */}
      {viewMode === 'table' && (
        <div className="bg-white border border-[#E2DFD7] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF9F6] border-b border-[#E2DFD7] text-[11px] font-semibold uppercase tracking-wider text-[#5B625D]">
                  <th className="py-2.5 px-3.5">#</th>
                  <th className="py-2.5 px-3.5">Stage</th>
                  <th className="py-2.5 px-3.5">Inputs & Outputs</th>
                  <th className="py-2.5 px-3.5">Energy Load</th>
                  <th className="py-2.5 px-3.5">Links</th>
                  <th className="py-2.5 px-3.5">Research Status</th>
                  <th className="py-2.5 px-3.5">Progress</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE8] text-xs">
                {sortedNodes.map((node) => {
                  const links = getNodeLinks(node.id);
                  return (
                    <tr
                      key={node.id}
                      onClick={() => {
                        setSelectedNodeId(node.id);
                        setDrawerOpen(true);
                      }}
                      className="hover:bg-[#FAF9F6] cursor-pointer"
                    >
                      <td className="py-3 px-3.5 font-mono text-[#5B625D]">{node.code}</td>
                      <td className="py-3 px-3.5">
                        <div className="font-medium text-[#1A1D1B]">{node.name}</div>
                        <div className="text-[11px] text-[#5B625D] line-clamp-1 max-w-xs">
                          {node.overview}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-[#3F4541] max-w-xs">
                        <div>
                          <span className="font-medium">In:</span> {node.inputs.slice(0, 2).join(', ') || '—'}
                        </div>
                        <div className="text-[#5B625D]">
                          <span className="font-medium text-[#1A1D1B]">Out:</span>{' '}
                          {node.outputs.slice(0, 2).join(', ') || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-[#5B625D] max-w-xs">
                        <span className="line-clamp-2">{node.energyRequirements}</span>
                      </td>
                      <td className="py-3 px-3.5 font-mono text-[11px] text-[#3F4541] whitespace-nowrap">
                        {links.problems.length}P · {links.stakeholders.length}S · {links.claims.length}E
                      </td>
                      <td className="py-3 px-3.5">
                        <Badge tone={toneForResearchStatus(node.researchStatus)}>
                          {node.researchStatus}
                        </Badge>
                      </td>
                      <td className="py-3 px-3.5 w-28">
                        <ProgressBar value={node.completionPercent} showValue />
                      </td>
                      <td
                        className="py-3 px-3.5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => openEditModal(node)}
                          className="p-1.5 text-[#5B625D] hover:text-[#1A1D1B] hover:bg-[#F3F1EB] rounded cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmNode(node)}
                          className="p-1.5 text-[#5B625D] hover:text-[#9E2A2B] hover:bg-[#FDF0EF] rounded cursor-pointer ml-1"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VIEW 3: DETAILED STAGE VIEW */}
      {viewMode === 'detailed' && (
        <div className="space-y-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {sortedNodes.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setSelectedNodeId(n.id)}
                className={`px-3 py-1.5 rounded-[5px] text-xs font-medium whitespace-nowrap border cursor-pointer transition-colors ${
                  selectedNode?.id === n.id
                    ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                    : 'bg-white text-[#3F4541] border-[#E2DFD7] hover:bg-[#F3F1EB]'
                }`}
              >
                {n.order}. {n.name}
              </button>
            ))}
          </div>

          {selectedNode && (
            <div className="bg-white border border-[#E2DFD7] rounded-md p-5">
              {renderNodeInspectorBody(selectedNode)}
            </div>
          )}
        </div>
      )}

      {/* Expandable Side Panel */}
      <SlideOver
        open={drawerOpen && !!selectedNode}
        onClose={() => setDrawerOpen(false)}
        title={selectedNode ? `${selectedNode.code} · ${selectedNode.name}` : ''}
        subtitle="Value-Chain Stage Inspector"
        expanded={drawerExpanded}
        onToggleExpand={() => setDrawerExpanded((v) => !v)}
        badge={
          selectedNode && (
            <Badge tone={toneForResearchStatus(selectedNode.researchStatus)}>
              {selectedNode.researchStatus}
            </Badge>
          )
        }
      >
        {selectedNode && renderNodeInspectorBody(selectedNode)}
      </SlideOver>

      {/* Add / Edit Stage Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingNode ? `Edit Stage: ${editingNode.name}` : 'Add Coconut Value-Chain Stage'}
        subtitle="Stages can be freely adapted as research uncovers regional or sub-process nuances."
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveNode}>
              {editingNode ? 'Save Changes' : 'Create Stage Node'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveNode} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block font-medium text-[#1A1D1B] mb-1">Stage Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Husk & Shell Valorization"
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Stage Code</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono focus:border-[#1B4D3E] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Sequence Order</label>
              <input
                type="number"
                min={1}
                value={form.order}
                onChange={(e) => setForm({ ...form, order: Number(e.target.value) })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono focus:border-[#1B4D3E] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Stage Overview</label>
            <textarea
              rows={2}
              value={form.overview}
              onChange={(e) => setForm({ ...form, overview: e.target.value })}
              className="w-full p-2.5 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Activities Performed (one per line)
              </label>
              <textarea
                rows={3}
                value={form.activitiesText}
                onChange={(e) => setForm({ ...form, activitiesText: e.target.value })}
                className="w-full p-2.5 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Challenges (one per line)
              </label>
              <textarea
                rows={3}
                value={form.challengesText}
                onChange={(e) => setForm({ ...form, challengesText: e.target.value })}
                className="w-full p-2.5 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Inputs (one per line)</label>
              <textarea
                rows={2}
                value={form.inputsText}
                onChange={(e) => setForm({ ...form, inputsText: e.target.value })}
                className="w-full p-2.5 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Outputs (one per line)</label>
              <textarea
                rows={2}
                value={form.outputsText}
                onChange={(e) => setForm({ ...form, outputsText: e.target.value })}
                className="w-full p-2.5 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Existing Technologies (one per line)
              </label>
              <textarea
                rows={2}
                value={form.existingTechnologiesText}
                onChange={(e) => setForm({ ...form, existingTechnologiesText: e.target.value })}
                className="w-full p-2.5 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Energy Requirements
              </label>
              <textarea
                rows={2}
                value={form.energyRequirements}
                onChange={(e) => setForm({ ...form, energyRequirements: e.target.value })}
                className="w-full p-2.5 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Research Status</label>
              <select
                value={form.researchStatus}
                onChange={(e) =>
                  setForm({ ...form, researchStatus: e.target.value as NodeResearchStatus })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white focus:border-[#1B4D3E] outline-none"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Research Completion ({form.completionPercent}%)
              </label>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={form.completionPercent}
                onChange={(e) => setForm({ ...form, completionPercent: Number(e.target.value) })}
                className="w-full mt-2 accent-[#1B4D3E]"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={!!deleteConfirmNode}
        onClose={() => setDeleteConfirmNode(null)}
        title="Delete Value-Chain Stage"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteConfirmNode(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deleteConfirmNode) {
                  deleteNode(deleteConfirmNode.id);
                  setDeleteConfirmNode(null);
                }
              }}
            >
              Delete Stage
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-[#3F4541]">
          Are you sure you want to remove{' '}
          <strong>{deleteConfirmNode?.name}</strong> from the coconut value chain? References from problems, stakeholders, and evidence records will be unlinked from this stage.
        </p>
      </Modal>
    </div>
  );
};
