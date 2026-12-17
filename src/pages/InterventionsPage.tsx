import React, { useState } from 'react';
import {
  Plus,
  Edit3,
  Trash2,
  Lightbulb,
  AlertCircle,
  ClipboardCheck,
  Layers,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  InterventionClassification,
  InterventionDevStatus,
  InterventionRecord,
  InterventionValidationStatus,
} from '../types/domain';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge, DemoBadge, toneForResearchStatus } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { SlideOver } from '../components/ui/SlideOver';

const CLASSIFICATIONS: InterventionClassification[] = ['Adapt', 'Improve', 'Innovate'];
const DEV_STATUSES: InterventionDevStatus[] = [
  'Concept',
  'Design & Scoping',
  'Prototype',
  'Field Pilot',
  'Ready for Scale',
];
const VAL_STATUSES: InterventionValidationStatus[] = [
  'Not Validated',
  'Stakeholder Reviewed',
  'Field Tested',
  'Validated',
];

export const InterventionsPage: React.FC = () => {
  const {
    dataset,
    navigateTo,
    notify,
  } = usePlatform();

  const [interventions, setInterventions] = useState<InterventionRecord[]>(
    () => dataset.interventions || []
  );
  const [selectedInterventionId, setSelectedInterventionId] = useState<string>(
    () => (dataset.interventions || [])[0]?.id || ''
  );

  const [viewMode, setViewMode] = useState<'cards' | 'by-problem'>('cards');
  const [filterClassification, setFilterClassification] = useState('all');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InterventionRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<InterventionRecord | null>(null);

  const [form, setForm] = useState<{
    name: string;
    problemIds: string[];
    nodeIds: string[];
    targetUsers: string;
    proposedFunctionality: string;
    existingAlternatives: string;
    classification: InterventionClassification;
    developmentStatus: InterventionDevStatus;
    evidenceIds: string[];
    validationStatus: InterventionValidationStatus;
  }>({
    name: '',
    problemIds: [],
    nodeIds: [],
    targetUsers: '',
    proposedFunctionality: '',
    existingAlternatives: '',
    classification: 'Improve',
    developmentStatus: 'Concept',
    evidenceIds: [],
    validationStatus: 'Not Validated',
  });

  const filtered = interventions.filter((inv) => {
    if (filterClassification !== 'all' && inv.classification !== filterClassification) return false;
    return true;
  });

  const activeIntervention =
    interventions.find((i) => i.id === selectedInterventionId) || null;

  const nodeNames = (ids: string[]) =>
    ids.map((id) => dataset.nodes.find((n) => n.id === id)?.name || id).join(', ');

  const problemTitles = (ids: string[]) =>
    ids.map((id) => dataset.problems.find((p) => p.id === id)?.title || id);

  const openCreate = (preselectedProblemId?: string) => {
    setEditing(null);
    const linkedProb = dataset.problems.find((p) => p.id === preselectedProblemId);
    setForm({
      name: '',
      problemIds: preselectedProblemId
        ? [preselectedProblemId]
        : dataset.problems[0]?.id
          ? [dataset.problems[0].id]
          : [],
      nodeIds: linkedProb?.nodeIds || [dataset.nodes[3]?.id || dataset.nodes[0]?.id || 'node-1'],
      targetUsers: '',
      proposedFunctionality: '',
      existingAlternatives: '',
      classification: 'Improve',
      developmentStatus: 'Concept',
      evidenceIds: [],
      validationStatus: 'Not Validated',
    });
    setModalOpen(true);
  };

  const openEdit = (inv: InterventionRecord) => {
    setEditing(inv);
    setForm({
      name: inv.name,
      problemIds: inv.problemIds,
      nodeIds: inv.nodeIds,
      targetUsers: inv.targetUsers,
      proposedFunctionality: inv.proposedFunctionality,
      existingAlternatives: inv.existingAlternatives,
      classification: inv.classification,
      developmentStatus: inv.developmentStatus,
      evidenceIds: inv.evidenceIds,
      validationStatus: inv.validationStatus,
    });
    setModalOpen(true);
  };

  const toggleId = (field: 'problemIds' | 'nodeIds' | 'evidenceIds', id: string) => {
    setForm((prev) => ({
      ...prev,
      [field]: prev[field].includes(id)
        ? prev[field].filter((x) => x !== id)
        : [...prev[field], id],
    }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      notify('Intervention name is required', undefined, 'warning');
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    if (editing) {
      setInterventions((prev) =>
        prev.map((i) => (i.id === editing.id ? { ...i, ...form, name: form.name.trim(), updatedAt: today } : i))
      );
      notify('Updated in local draft state', undefined, 'success');
    } else {
      const rec: InterventionRecord = {
        ...form,
        id: `int-${Date.now()}`,
        name: form.name.trim(),
        isInitialConcept: false,
        isDemoData: false,
        updatedAt: today,
      };
      setInterventions((prev) => [rec, ...prev]);
      notify('Added in local draft state', undefined, 'success');
    }
    setModalOpen(false);
  };

  const renderInterventionCard = (inv: InterventionRecord) => (
    <div
      key={inv.id}
      onClick={() => {
        setSelectedInterventionId(inv.id);
        setDrawerOpen(true);
      }}
      className="bg-white border border-[#E2DFD7] hover:border-[#1B4D3E]/60 rounded-md p-4 flex flex-col justify-between cursor-pointer transition-colors"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <Badge tone="forest">{inv.classification}</Badge>
            <Badge tone={toneForResearchStatus(inv.developmentStatus)}>
              {inv.developmentStatus}
            </Badge>
            {inv.isInitialConcept && (
              <DemoBadge label="INITIAL CONCEPT" show={dataset.settings.showDemoBadges} />
            )}
          </div>
          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => openEdit(inv)}
              className="p-1 text-[#5B625D] hover:text-[#1A1D1B] hover:bg-[#F3F1EB] rounded cursor-pointer"
              title="Edit"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setDeleteTarget(inv)}
              className="p-1 text-[#5B625D] hover:text-[#9E2A2B] hover:bg-[#FDF0EF] rounded cursor-pointer"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div>
          <h3 className="text-[14px] font-semibold text-[#1A1D1B] flex items-center gap-1.5">
            <Lightbulb className="w-4 h-4 text-[#1B4D3E] shrink-0" />
            {inv.name}
          </h3>
          <p className="text-xs text-[#5B625D] mt-1 line-clamp-3 leading-relaxed">
            {inv.proposedFunctionality}
          </p>
        </div>

        <div className="space-y-1.5 pt-2 border-t border-[#F0EEE8] text-xs">
          <div>
            <span className="font-medium text-[#1A1D1B]">Problem(s):</span>{' '}
            <span className="text-[#5B625D]">
              {problemTitles(inv.problemIds).join('; ') || 'Unlinked'}
            </span>
          </div>
          <div>
            <span className="font-medium text-[#1A1D1B]">Node(s):</span>{' '}
            <span className="text-[#5B625D]">{nodeNames(inv.nodeIds) || '—'}</span>
          </div>
          <div>
            <span className="font-medium text-[#1A1D1B]">Target Users:</span>{' '}
            <span className="text-[#5B625D]">{inv.targetUsers || '—'}</span>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-2.5 border-t border-[#F0EEE8] flex items-center justify-between gap-2">
        <Badge tone={toneForResearchStatus(inv.validationStatus)}>
          {inv.validationStatus}
        </Badge>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            navigateTo('solution-disease');
          }}
          className="text-[11px] font-medium text-[#1B4D3E] hover:underline flex items-center gap-1 cursor-pointer"
        >
          <ClipboardCheck className="w-3.5 h-3.5" />
          Project Solutions
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Interventions"
        subtitle="Manage proposed Adapt / Improve / Innovate coconut interventions and map multiple candidate solutions per problem."
        showDemoTag
        demoLabel="CONCEPT REGISTRY"
        actions={
          <>
            <div className="inline-flex rounded-[6px] border border-[#E2DFD7] bg-[#F3F1EB] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`px-2.5 py-1 text-xs font-medium rounded-[4px] cursor-pointer ${
                  viewMode === 'cards'
                    ? 'bg-white text-[#1B4D3E] shadow-xs'
                    : 'text-[#5B625D] hover:text-[#1A1D1B]'
                }`}
              >
                All Interventions
              </button>
              <button
                type="button"
                onClick={() => setViewMode('by-problem')}
                className={`px-2.5 py-1 text-xs font-medium rounded-[4px] cursor-pointer ${
                  viewMode === 'by-problem'
                    ? 'bg-white text-[#1B4D3E] shadow-xs'
                    : 'text-[#5B625D] hover:text-[#1A1D1B]'
                }`}
              >
                Map by Problem
              </button>
            </div>
            <Button variant="primary" size="sm" onClick={() => openCreate()}>
              <Plus className="w-3.5 h-3.5" />
              Add Intervention
            </Button>
          </>
        }
      />

      {/* Classification Filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs text-[#5B625D]">Classification:</span>
        {['all', ...CLASSIFICATIONS].map((cls) => (
          <button
            key={cls}
            type="button"
            onClick={() => setFilterClassification(cls)}
            className={`px-2.5 py-1 rounded text-xs border cursor-pointer ${
              filterClassification === cls
                ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                : 'bg-white text-[#3F4541] border-[#E2DFD7] hover:bg-[#F3F1EB]'
            }`}
          >
            {cls === 'all' ? 'All' : cls}
          </button>
        ))}
      </div>

      {/* View 1: All Interventions Grid */}
      {viewMode === 'cards' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(renderInterventionCard)}
        </div>
      )}

      {/* View 2: One Problem -> Multiple Interventions Mapping */}
      {viewMode === 'by-problem' && (
        <div className="space-y-4">
          {dataset.problems.map((prob) => {
            const linked = filtered.filter((i) => i.problemIds.includes(prob.id));
            return (
              <div
                key={prob.id}
                className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-3"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-[#F0EEE8]">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <AlertCircle className="w-4 h-4 text-[#9E2A2B]" />
                      <span className="text-[13.5px] font-semibold text-[#1A1D1B]">
                        {prob.title}
                      </span>
                      <Badge tone={toneForResearchStatus(prob.severity)}>{prob.severity}</Badge>
                    </div>
                    <div className="text-xs text-[#5B625D] mt-0.5 flex items-center gap-1.5">
                      <Layers className="w-3 h-3" />
                      Nodes: {nodeNames(prob.nodeIds)} · Affected: {prob.affectedStakeholderCategory}
                    </div>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => openCreate(prob.id)}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Solution for Problem
                  </Button>
                </div>

                {linked.length === 0 ? (
                  <p className="text-xs text-[#7C837E] italic">
                    No interventions linked to this problem yet. Click "Add Solution for Problem" to propose one or more options.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {linked.map(renderInterventionCard)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Detail SlideOver */}
      <SlideOver
        open={drawerOpen && !!activeIntervention}
        onClose={() => setDrawerOpen(false)}
        title={activeIntervention?.name || ''}
        subtitle={
          activeIntervention
            ? `${activeIntervention.classification} · ${activeIntervention.developmentStatus}`
            : ''
        }
        badge={
          activeIntervention && (
            <Badge tone={toneForResearchStatus(activeIntervention.validationStatus)}>
              {activeIntervention.validationStatus}
            </Badge>
          )
        }
        footer={
          activeIntervention && (
            <>
              <Button variant="secondary" size="sm" onClick={() => openEdit(activeIntervention)}>
                Edit Intervention
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setDrawerOpen(false);
                  navigateTo('solution-disease');
                }}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                Open Project Solutions
              </Button>
            </>
          )
        }
      >
        {activeIntervention && (
          <div className="space-y-4 text-xs">
            <div>
              <div className="font-semibold text-[#1A1D1B] mb-1">Problems Addressed</div>
              <div className="flex flex-wrap gap-1.5">
                {problemTitles(activeIntervention.problemIds).map((t, i) => (
                  <Badge key={i} tone="red">
                    {t}
                  </Badge>
                ))}
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#1A1D1B] mb-1">Associated Value-Chain Nodes</div>
              <div className="flex flex-wrap gap-1.5">
                {activeIntervention.nodeIds.map((nid) => {
                  const node = dataset.nodes.find((n) => n.id === nid);
                  return (
                    <Badge key={nid} tone="forest">
                      {node ? `${node.code} ${node.name}` : nid}
                    </Badge>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="font-semibold text-[#1A1D1B] mb-1">Target Users</div>
              <p className="text-[#3F4541] bg-[#FAF9F6] p-3 rounded border border-[#E2DFD7]">
                {activeIntervention.targetUsers}
              </p>
            </div>

            <div>
              <div className="font-semibold text-[#1A1D1B] mb-1">Proposed Functionality</div>
              <p className="text-[#3F4541] bg-[#FAF9F6] p-3 rounded border border-[#E2DFD7] leading-relaxed">
                {activeIntervention.proposedFunctionality}
              </p>
            </div>

            <div>
              <div className="font-semibold text-[#1A1D1B] mb-1">Existing Alternatives</div>
              <p className="text-[#3F4541] bg-[#FAF9F6] p-3 rounded border border-[#E2DFD7] leading-relaxed">
                {activeIntervention.existingAlternatives || 'None documented.'}
              </p>
            </div>

            <div>
              <div className="font-semibold text-[#1A1D1B] mb-1">
                Linked Evidence References ({activeIntervention.evidenceIds.length})
              </div>
              {activeIntervention.evidenceIds.length === 0 ? (
                <p className="text-[#7C837E]">No evidence claims linked yet.</p>
              ) : (
                <div className="space-y-1.5">
                  {activeIntervention.evidenceIds.map((eid) => {
                    const clm = dataset.claims.find((c) => c.id === eid);
                    if (!clm) return null;
                    return (
                      <div
                        key={eid}
                        className="p-2.5 rounded bg-[#FAF9F6] border border-[#E2DFD7]"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <Badge tone={toneForResearchStatus(clm.verificationStatus)}>
                            {clm.verificationStatus}
                          </Badge>
                          <span className="font-mono text-[10.5px] text-[#5B625D]">
                            {clm.publisher}
                          </span>
                        </div>
                        <p className="text-[#1A1D1B]">{clm.claim}</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </SlideOver>

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Intervention: ${editing.name}` : 'Add Coconut Intervention'}
        subtitle="Connect one or more problems and value-chain stages to this intervention."
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSave}>
              {editing ? 'Save Changes' : 'Create Intervention'}
            </Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Intervention Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g., Solar-Assisted Dehusking Unit"
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Target Users</label>
              <input
                type="text"
                value={form.targetUsers}
                onChange={(e) => setForm({ ...form, targetUsers: e.target.value })}
                placeholder="e.g., Harvest workers, smallholder FPOs"
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1.5">
              Problems Addressed (select one or multiple)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {dataset.problems.map((p) => {
                const selected = form.problemIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleId('problemIds', p.id)}
                    className={`px-2.5 py-1 rounded border text-[11px] cursor-pointer ${
                      selected
                        ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                        : 'bg-[#FAF9F6] text-[#3F4541] border-[#E2DFD7]'
                    }`}
                  >
                    {p.title}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1.5">
              Associated Value-Chain Node(s)
            </label>
            <div className="flex flex-wrap gap-1.5">
              {dataset.nodes.map((n) => {
                const selected = form.nodeIds.includes(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => toggleId('nodeIds', n.id)}
                    className={`px-2 py-1 rounded border text-[11px] cursor-pointer ${
                      selected
                        ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                        : 'bg-[#FAF9F6] text-[#3F4541] border-[#E2DFD7]'
                    }`}
                  >
                    {n.code} {n.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Proposed Functionality</label>
            <textarea
              rows={3}
              value={form.proposedFunctionality}
              onChange={(e) => setForm({ ...form, proposedFunctionality: e.target.value })}
              className="w-full p-2.5 rounded border border-[#E2DFD7] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Existing Alternatives</label>
            <textarea
              rows={2}
              value={form.existingAlternatives}
              onChange={(e) => setForm({ ...form, existingAlternatives: e.target.value })}
              className="w-full p-2.5 rounded border border-[#E2DFD7] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Adapt / Improve / Innovate
              </label>
              <select
                value={form.classification}
                onChange={(e) =>
                  setForm({
                    ...form,
                    classification: e.target.value as InterventionClassification,
                  })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                {CLASSIFICATIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Development Status</label>
              <select
                value={form.developmentStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    developmentStatus: e.target.value as InterventionDevStatus,
                  })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                {DEV_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">User Validation Status</label>
              <select
                value={form.validationStatus}
                onChange={(e) =>
                  setForm({
                    ...form,
                    validationStatus: e.target.value as InterventionValidationStatus,
                  })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                {VAL_STATUSES.map((v) => (
                  <option key={v} value={v}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1.5">
              Evidence References
            </label>
            <div className="space-y-1 max-h-32 overflow-y-auto border border-[#E2DFD7] rounded p-2 bg-[#FAF9F6]">
              {dataset.claims.map((c) => {
                const checked = form.evidenceIds.includes(c.id);
                return (
                  <label
                    key={c.id}
                    className="flex items-start gap-2 text-[11px] cursor-pointer py-1"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleId('evidenceIds', c.id)}
                      className="mt-0.5 accent-[#1B4D3E]"
                    />
                    <span className="text-[#1A1D1B]">
                      <strong>[{c.verificationStatus}]</strong> {c.claim}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      {/* Delete Confirm */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Intervention"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (deleteTarget) {
                  setInterventions((prev) => prev.filter((i) => i.id !== deleteTarget.id));
                  if (selectedInterventionId === deleteTarget.id) setSelectedInterventionId('');
                  setDeleteTarget(null);
                }
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-[13px] text-[#3F4541]">
          Remove <strong>{deleteTarget?.name}</strong> from Interventions?
        </p>
      </Modal>
    </div>
  );
};
