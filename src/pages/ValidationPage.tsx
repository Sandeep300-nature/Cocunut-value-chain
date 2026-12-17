import React, { useState, useEffect } from 'react';
import {
  ClipboardCheck,
  Save,
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  CircleDashed,
  Info,
  FlaskConical,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { ValidationBenchmarkRecord } from '../types/domain';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';

interface BenchmarkFieldConfig {
  key: keyof Omit<
    ValidationBenchmarkRecord,
    'interventionId' | 'dossierTitle' | 'linkedNodeId' | 'updatedAt'
  >;
  label: string;
  emptyHint: string;
}

const BENCHMARK_FIELDS: BenchmarkFieldConfig[] = [
  {
    key: 'problemValidation',
    label: '1. Problem Validation',
    emptyHint:
      'No field problem validation recorded yet. Log sample size, cluster observations, and confirmation notes.',
  },
  {
    key: 'endUserFeedback',
    label: '2. End-User Feedback',
    emptyHint:
      'No end-user feedback recorded yet. Capture qualitative responses from primary value-chain actors.',
  },
  {
    key: 'technicalSpecifications',
    label: '3. Technical Specifications',
    emptyHint:
      'Technical specifications unavailable. Document dimensions, power rating, throughput, or operational constraints.',
  },
  {
    key: 'costAndInvestment',
    label: '4. Cost and Investment',
    emptyHint:
      'No verified cost or capex figures entered. Avoid estimated figures until verified quotes are obtained.',
  },
  {
    key: 'businessModel',
    label: '5. Business Model',
    emptyHint:
      'Business model not yet documented. Define ownership (FPO, micro-entrepreneur, service model) and fee structure.',
  },
  {
    key: 'expectedIncomeImpact',
    label: '6. Expected Income Impact',
    emptyHint:
      'No baseline or income-impact data recorded yet. Leave empty until verified pilot economics are available.',
  },
  {
    key: 'maintenanceRequirements',
    label: '7. Maintenance Requirements',
    emptyHint:
      'Maintenance schedule and spare-parts availability not yet documented.',
  },
  {
    key: 'capacityBuildingRequirements',
    label: '8. Capacity-Building Requirements',
    emptyHint:
      'Training duration, safety onboarding, and institutional delivery needs not yet recorded.',
  },
  {
    key: 'pilotImplementationPlan',
    label: '9. Pilot Implementation Plan',
    emptyHint: 'No pilot site, timeline, or evaluation protocol entered yet.',
  },
  {
    key: 'validationResults',
    label: '10. Validation Results',
    emptyHint:
      'Pilot validation results unavailable — awaiting field deployment and measurement.',
  },
];

const createEmptyDossier = (
  id: string,
  dossierTitle: string,
  linkedNodeId = ''
): ValidationBenchmarkRecord => ({
  interventionId: id,
  dossierTitle,
  linkedNodeId,
  problemValidation: '',
  endUserFeedback: '',
  technicalSpecifications: '',
  costAndInvestment: '',
  businessModel: '',
  expectedIncomeImpact: '',
  maintenanceRequirements: '',
  capacityBuildingRequirements: '',
  pilotImplementationPlan: '',
  validationResults: '',
  updatedAt: new Date().toISOString().slice(0, 10),
});

export const ValidationPage: React.FC = () => {
  const { dataset, upsertValidation, deleteValidation, navigateTo, notify } =
    usePlatform();

  const [selectedId, setSelectedId] = useState<string>(
    () => dataset.validations[0]?.interventionId || ''
  );
  const [editingField, setEditingField] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newNodeId, setNewNodeId] = useState(dataset.nodes[0]?.id || '');

  const activeRecord =
    dataset.validations.find((v) => v.interventionId === selectedId) ||
    dataset.validations[0] ||
    null;

  const [draft, setDraft] = useState<ValidationBenchmarkRecord | null>(activeRecord);

  useEffect(() => {
    setDraft(activeRecord ? { ...activeRecord } : null);
    setEditingField(null);
  }, [activeRecord?.interventionId, activeRecord?.updatedAt]);

  const handleCreateDossier = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      notify('Dossier title required', 'Enter a name for this validation dossier.', 'warning');
      return;
    }
    const id = `val-${Date.now()}`;
    const created = createEmptyDossier(id, newTitle.trim(), newNodeId);
    upsertValidation(created);
    setSelectedId(id);
    setNewTitle('');
    setCreateOpen(false);
  };

  const resolveDossierTitle = (rec: ValidationBenchmarkRecord) => {
    if (rec.dossierTitle) return rec.dossierTitle;
    const legacyMatch = (dataset.interventions || []).find(
      (i) => i.id === rec.interventionId
    );
    return legacyMatch ? legacyMatch.name : `Validation Dossier (${rec.interventionId})`;
  };

  const resolveNodeName = (nodeId?: string) => {
    if (!nodeId) return null;
    const n = dataset.nodes.find((node) => node.id === nodeId);
    return n ? `${n.code} · ${n.name}` : null;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Validation & Benchmarking"
        subtitle={`Structured field validation and benchmarking dossiers for ${dataset.settings.activeCrop || 'Coconut'} value-chain research. Empty states indicate metrics awaiting field evidence.`}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigateTo('research-workspace')}
            >
              <FlaskConical className="w-3.5 h-3.5 text-[#1B4D3E]" />
              Research Workspace
            </Button>
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              New Validation Dossier
            </Button>
          </>
        }
      />

      {!activeRecord || !draft ? (
        <EmptyState
          icon={<ClipboardCheck className="w-4 h-4" />}
          title="No validation dossiers created yet"
          description="This platform does not assume predefined solutions for a crop. Once evidence-backed opportunities emerge from Research Workspace and Evidence Library, create a validation dossier here to record field benchmarking."
          action={
            <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              Create Validation Dossier
            </Button>
          }
        />
      ) : (
        <>
          {/* Dossier Selector Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {dataset.validations.map((rec) => {
              const isSelected = rec.interventionId === activeRecord.interventionId;
              return (
                <button
                  key={rec.interventionId}
                  type="button"
                  onClick={() => setSelectedId(rec.interventionId)}
                  className={`px-3 py-1.5 rounded-[5px] text-xs font-medium whitespace-nowrap border cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                      : 'bg-white text-[#3F4541] border-[#E2DFD7] hover:bg-[#F3F1EB]'
                  }`}
                >
                  {resolveDossierTitle(rec)}
                </button>
              );
            })}
          </div>

          {/* Selected Dossier Overview & Completeness */}
          {(() => {
            const populatedCount = BENCHMARK_FIELDS.filter(
              (f) => draft[f.key].trim().length > 0
            ).length;
            const completeness = Math.round((populatedCount / BENCHMARK_FIELDS.length) * 100);
            const nodeLabel = resolveNodeName(draft.linkedNodeId);

            return (
              <div className="bg-white border border-[#E2DFD7] rounded-md p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <ClipboardCheck className="w-4 h-4 text-[#1B4D3E]" />
                    <h2 className="text-[14px] font-semibold text-[#1A1D1B]">
                      {resolveDossierTitle(draft)}
                    </h2>
                    {nodeLabel && <Badge tone="forest">{nodeLabel}</Badge>}
                    <Badge tone="neutral">{dataset.settings.activeCrop || 'Coconut'}</Badge>
                  </div>
                  <p className="text-xs text-[#5B625D]">
                    Last updated: <span className="font-mono">{draft.updatedAt || '—'}</span>
                  </p>
                </div>

                <div className="flex items-center gap-3 shrink-0 flex-wrap">
                  <div className="w-56">
                    <ProgressBar
                      value={completeness}
                      label={`Field Dossier Completeness (${populatedCount}/10)`}
                      showValue
                    />
                  </div>
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      upsertValidation(draft);
                      setEditingField(null);
                    }}
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Record
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() => {
                      deleteValidation(activeRecord.interventionId);
                      setSelectedId('');
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            );
          })()}

          {/* Integrity Notice */}
          <div className="bg-white border border-[#E2DFD7] rounded-md px-4 py-2.5 flex items-center gap-2.5 text-xs text-[#3F4541]">
            <Info className="w-4 h-4 text-[#1B4D3E] shrink-0" />
            <span>
              Fields without verified field or engineering data intentionally remain in an{' '}
              <strong>empty state</strong> rather than displaying assumed cost or income figures.
            </span>
          </div>

          {/* 10 Benchmark Dimensions Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {BENCHMARK_FIELDS.map((field) => {
              const value = draft[field.key];
              const hasData = value.trim().length > 0;
              const isEditing = editingField === field.key;

              return (
                <div
                  key={field.key}
                  className="bg-white border border-[#E2DFD7] rounded-md p-4 flex flex-col justify-between space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {hasData ? (
                        <CheckCircle2 className="w-4 h-4 text-[#1B4D3E] shrink-0" />
                      ) : (
                        <CircleDashed className="w-4 h-4 text-[#9EA49F] shrink-0" />
                      )}
                      <h3 className="text-[13px] font-semibold text-[#1A1D1B]">{field.label}</h3>
                    </div>
                    {!isEditing && (
                      <button
                        type="button"
                        onClick={() => setEditingField(field.key)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1B4D3E] hover:underline cursor-pointer"
                      >
                        {hasData ? (
                          <>
                            <Edit3 className="w-3 h-3" /> Edit
                          </>
                        ) : (
                          <>
                            <Plus className="w-3 h-3" /> Record Data
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="space-y-2">
                      <textarea
                        rows={4}
                        autoFocus
                        value={value}
                        onChange={(e) =>
                          setDraft({ ...draft, [field.key]: e.target.value })
                        }
                        placeholder={field.emptyHint}
                        className="w-full p-2.5 text-xs rounded border border-[#1B4D3E] outline-none leading-relaxed"
                      />
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setEditingField(null)}
                        >
                          Done
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            upsertValidation(draft);
                            setEditingField(null);
                          }}
                        >
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : hasData ? (
                    <p className="text-xs text-[#3F4541] leading-relaxed whitespace-pre-wrap bg-[#FAF9F6] p-3 rounded border border-[#E2DFD7]">
                      {value}
                    </p>
                  ) : (
                    <div className="border border-dashed border-[#D5D1C7] rounded bg-[#FAF9F6] p-3.5 text-xs text-[#7C837E]">
                      <div className="font-medium text-[#5B625D] mb-0.5">
                        Data Not Yet Available
                      </div>
                      <p className="text-[11.5px] leading-relaxed">{field.emptyHint}</p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Create Validation Dossier Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Validation & Benchmarking Dossier"
        subtitle="Document field validation for an evidence-backed opportunity identified during crop research."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleCreateDossier}>
              Create Dossier
            </Button>
          </>
        }
      >
        <form onSubmit={handleCreateDossier} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">
              Opportunity / Candidate Solution Title *
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Evidence-backed post-harvest moisture assessment"
              className="w-full h-9 px-3 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
            />
          </div>
          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">
              Associated Value-Chain Node
            </label>
            <select
              value={newNodeId}
              onChange={(e) => setNewNodeId(e.target.value)}
              className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
            >
              <option value="">None / Cross-Stage</option>
              {dataset.nodes.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.code} · {n.name}
                </option>
              ))}
            </select>
          </div>
        </form>
      </Modal>
    </div>
  );
};
