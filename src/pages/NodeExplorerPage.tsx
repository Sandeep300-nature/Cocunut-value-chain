import React, { useState, useEffect } from 'react';
import {
  Save,
  Plus,
  X,
  Search,
  CheckCircle2,
  Users,
  BookOpen,
  Zap,
  AlertCircle,
  ExternalLink,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { NodeResearchStatus, ValueChainNode } from '../types/domain';
import { PageHeader } from '../components/ui/PageHeader';
import { Badge, DemoBadge, toneForResearchStatus } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { Button } from '../components/ui/Button';

const NODE_STATUSES: NodeResearchStatus[] = [
  'Not Started',
  'Initial Mapping (Unverified)',
  'In Research',
  'Pending Verification',
  'Verified',
];

export const NodeExplorerPage: React.FC = () => {
  const { dataset, selectedNodeId, setSelectedNodeId, updateNode, navigateTo } = usePlatform();
  const [search, setSearch] = useState('');

  const sortedNodes = [...dataset.nodes].sort((a, b) => a.order - b.order);
  const filteredNodes = sortedNodes.filter(
    (n) =>
      n.name.toLowerCase().includes(search.toLowerCase()) ||
      n.code.toLowerCase().includes(search.toLowerCase())
  );

  const activeNode: ValueChainNode | undefined =
    sortedNodes.find((n) => n.id === selectedNodeId) || sortedNodes[0];

  const [draft, setDraft] = useState<ValueChainNode | null>(activeNode || null);
  const [newActivity, setNewActivity] = useState('');
  const [newPractice, setNewPractice] = useState('');
  const [newTech, setNewTech] = useState('');
  const [newChallenge, setNewChallenge] = useState('');

  useEffect(() => {
    if (activeNode) {
      setDraft({ ...activeNode });
    }
  }, [activeNode?.id, activeNode?.updatedAt]);

  if (!activeNode || !draft) {
    return (
      <div className="p-6 text-sm text-[#5B625D]">
        No value-chain nodes available. Add a stage in Coconut Value Chain first.
      </div>
    );
  }

  const linkedStakeholders = dataset.stakeholders.filter((s) => s.nodeIds.includes(activeNode.id));
  const linkedProblems = dataset.problems.filter((p) => p.nodeIds.includes(activeNode.id));
  const linkedClaims = dataset.claims.filter((c) => c.nodeIds.includes(activeNode.id));
  const linkedDocs = dataset.documents.filter((d) => d.nodeIds.includes(activeNode.id));

  const addListItem = (
    field: 'activities' | 'existingPractices' | 'existingTechnologies' | 'challenges',
    val: string,
    clearFn: (v: string) => void
  ) => {
    const trimmed = val.trim();
    if (!trimmed) return;
    setDraft((prev) => (prev ? { ...prev, [field]: [...prev[field], trimmed] } : prev));
    clearFn('');
  };

  const removeListItem = (
    field: 'activities' | 'existingPractices' | 'existingTechnologies' | 'challenges',
    idx: number
  ) => {
    setDraft((prev) =>
      prev ? { ...prev, [field]: prev[field].filter((_, i) => i !== idx) } : prev
    );
  };

  const handleSave = () => {
    updateNode(activeNode.id, {
      name: draft.name.trim() || activeNode.name,
      overview: draft.overview,
      activities: draft.activities,
      existingPractices: draft.existingPractices,
      existingTechnologies: draft.existingTechnologies,
      challenges: draft.challenges,
      energyRequirements: draft.energyRequirements,
      researchStatus: draft.researchStatus,
      completionPercent: draft.completionPercent,
      isInitialDraft: draft.researchStatus !== 'Verified',
    });
  };

  const renderEditableList = (
    title: string,
    field: 'activities' | 'existingPractices' | 'existingTechnologies' | 'challenges',
    inputVal: string,
    setInputVal: (v: string) => void,
    placeholder: string
  ) => (
    <div className="bg-white border border-[#E2DFD7] rounded-md p-4">
      <div className="text-xs font-semibold text-[#1A1D1B] mb-2.5">{title}</div>
      <div className="space-y-1.5 mb-3">
        {draft[field].length === 0 ? (
          <p className="text-xs text-[#7C837E] italic">No entries added yet.</p>
        ) : (
          draft[field].map((item, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-2 px-2.5 py-1.5 rounded bg-[#FAF9F6] border border-[#E2DFD7] text-xs text-[#1A1D1B]"
            >
              <span className="leading-relaxed">{item}</span>
              <button
                type="button"
                onClick={() => removeListItem(field, idx)}
                className="text-[#7C837E] hover:text-[#9E2A2B] p-0.5 shrink-0 cursor-pointer"
                title="Remove item"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={inputVal}
          onChange={(e) => setInputVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              addListItem(field, inputVal, setInputVal);
            }
          }}
          placeholder={placeholder}
          className="flex-1 h-8 px-2.5 text-xs rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
        />
        <Button
          variant="secondary"
          size="sm"
          onClick={() => addListItem(field, inputVal, setInputVal)}
        >
          <Plus className="w-3.5 h-3.5" />
          Add
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Node Explorer"
        subtitle="Stage-by-stage research record editor for documenting coconut activities, practices, energy loads, and linked evidence."
        showDemoTag
        demoLabel="NODE RESEARCH WORKSPACE"
        actions={
          <Button variant="primary" size="sm" onClick={handleSave}>
            <Save className="w-3.5 h-3.5" />
            Save Stage Record
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Master List with Progress Indicators */}
        <div className="lg:col-span-4 xl:col-span-3 bg-white border border-[#E2DFD7] rounded-md overflow-hidden">
          <div className="p-3 border-b border-[#E2DFD7] bg-[#FAF9F6]">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#7C837E] absolute left-2.5 top-2.5" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter nodes..."
                className="w-full h-8 pl-8 pr-2.5 text-xs rounded border border-[#E2DFD7] bg-white focus:border-[#1B4D3E] outline-none"
              />
            </div>
          </div>

          <div className="divide-y divide-[#F0EEE8] max-h-[680px] overflow-y-auto">
            {filteredNodes.map((node) => {
              const isSelected = node.id === activeNode.id;
              return (
                <button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  className={`w-full text-left px-3.5 py-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EAF2EE]/75 border-l-2 border-l-[#1B4D3E]'
                      : 'hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-[11px] font-medium text-[#1B4D3E]">
                      {node.code}
                    </span>
                    <span className="font-mono text-[11px] text-[#5B625D]">
                      {node.completionPercent}%
                    </span>
                  </div>
                  <div className="text-[13px] font-medium text-[#1A1D1B] truncate">
                    {node.order}. {node.name}
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={node.completionPercent} />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[10.5px] text-[#5B625D]">
                    <span className="truncate">{node.researchStatus}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Research Record Workspace */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-5">
          {/* Header & Status Controls */}
          <div className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#EAF2EE] text-[#1B4D3E] border border-[#C4D9CE] font-semibold">
                  {draft.code}
                </span>
                <Badge tone={toneForResearchStatus(draft.researchStatus)}>
                  {draft.researchStatus}
                </Badge>
                {draft.isDemoData && (
                  <DemoBadge label="DEMO RECORD" show={dataset.settings.showDemoBadges} />
                )}
              </div>
              <span className="text-[11px] text-[#5B625D] font-mono">
                Last updated: {activeNode.updatedAt}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-1">
                <label className="block text-xs font-medium text-[#1A1D1B] mb-1">
                  Node Name
                </label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                  className="w-full h-9 px-3 text-[13px] font-medium rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1A1D1B] mb-1">
                  Research Completion Status
                </label>
                <select
                  value={draft.researchStatus}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      researchStatus: e.target.value as NodeResearchStatus,
                    })
                  }
                  className="w-full h-9 px-2.5 text-xs rounded border border-[#E2DFD7] bg-white focus:border-[#1B4D3E] outline-none"
                >
                  {NODE_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#1A1D1B] mb-1">
                  Completion Progress ({draft.completionPercent}%)
                </label>
                <div className="flex items-center gap-3 h-9">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={draft.completionPercent}
                    onChange={(e) =>
                      setDraft({ ...draft, completionPercent: Number(e.target.value) })
                    }
                    className="flex-1 accent-[#1B4D3E]"
                  />
                  <CheckCircle2 className="w-4 h-4 text-[#1B4D3E] shrink-0" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#1A1D1B] mb-1">
                Stage Description / Scope
              </label>
              <textarea
                rows={3}
                value={draft.overview}
                onChange={(e) => setDraft({ ...draft, overview: e.target.value })}
                className="w-full p-2.5 text-xs rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none leading-relaxed"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-medium text-[#1A1D1B] mb-1">
                <Zap className="w-3.5 h-3.5 text-[#8A5A00]" />
                Energy Requirements & Decentralized Clean Energy Notes
              </label>
              <textarea
                rows={2}
                value={draft.energyRequirements}
                onChange={(e) => setDraft({ ...draft, energyRequirements: e.target.value })}
                className="w-full p-2.5 text-xs rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>
          </div>

          {/* Editable Research Lists */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {renderEditableList(
              'Activities Performed',
              'activities',
              newActivity,
              setNewActivity,
              'Add stage activity...'
            )}
            {renderEditableList(
              'Existing Practices',
              'existingPractices',
              newPractice,
              setNewPractice,
              'Add existing field practice...'
            )}
            {renderEditableList(
              'Technologies Used',
              'existingTechnologies',
              newTech,
              setNewTech,
              'Add tool or technology...'
            )}
            {renderEditableList(
              'Stage Challenges',
              'challenges',
              newChallenge,
              setNewChallenge,
              'Add stage challenge...'
            )}
          </div>

          {/* Cross-Linked Entities: Stakeholders, Interventions, Problems, Evidence */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Stakeholders */}
            <div className="bg-white border border-[#E2DFD7] rounded-md p-4">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1D1B]">
                  <Users className="w-3.5 h-3.5 text-[#1E4E79]" />
                  Stakeholders ({linkedStakeholders.length})
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('stakeholders')}
                  className="text-[11px] text-[#1B4D3E] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  Manage <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {linkedStakeholders.length === 0 ? (
                <p className="text-xs text-[#7C837E]">No stakeholders linked to this stage.</p>
              ) : (
                <div className="space-y-1.5">
                  {linkedStakeholders.map((s) => (
                    <div
                      key={s.id}
                      className="p-2 rounded bg-[#FAF9F6] border border-[#E2DFD7] flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium text-[#1A1D1B] truncate">{s.name}</div>
                        <div className="text-[11px] text-[#5B625D] truncate">{s.location}</div>
                      </div>
                      <Badge tone="neutral">{s.category}</Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Linked Problems */}
            <div className="bg-white border border-[#E2DFD7] rounded-md p-4">
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1D1B]">
                  <AlertCircle className="w-3.5 h-3.5 text-[#9E2A2B]" />
                  Associated Problems ({linkedProblems.length})
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('research-workspace')}
                  className="text-[11px] text-[#1B4D3E] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  AI Research <ExternalLink className="w-3 h-3" />
                </button>
              </div>
              {linkedProblems.length === 0 ? (
                <p className="text-xs text-[#7C837E]">No problems discovered for this stage yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {linkedProblems.map((p) => (
                    <div
                      key={p.id}
                      className="w-full text-left p-2 rounded bg-[#FDF9F8] border border-[#ECC7C5] text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-[#1A1D1B]">{p.title}</span>
                        <Badge tone={toneForResearchStatus(p.severity)}>{p.severity}</Badge>
                      </div>
                      <div className="text-[11px] text-[#5B625D] mt-0.5 line-clamp-1">
                        {p.affectedStakeholderCategory} · {p.validationStatus}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Evidence References */}
          <div className="bg-white border border-[#E2DFD7] rounded-md p-4">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1D1B]">
                <BookOpen className="w-3.5 h-3.5 text-[#8A5A00]" />
                Evidence References ({linkedClaims.length} claims · {linkedDocs.length} documents)
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigateTo('evidence-library')}
              >
                Open Evidence Library
              </Button>
            </div>
            {linkedClaims.length === 0 && linkedDocs.length === 0 ? (
              <p className="text-xs text-[#7C837E]">
                No evidence documents or verified claims attached to this stage yet.
              </p>
            ) : (
              <div className="space-y-2">
                {linkedClaims.map((c) => (
                  <div
                    key={c.id}
                    className="p-2.5 rounded bg-[#FAF9F6] border border-[#E2DFD7] text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <Badge tone={toneForResearchStatus(c.verificationStatus)}>
                        {c.verificationStatus}
                      </Badge>
                      <span className="font-mono text-[11px] text-[#5B625D]">
                        {c.publisher} · Page {c.pageNumber}
                      </span>
                    </div>
                    <p className="text-[#1A1D1B]">{c.claim}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
