import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  MapPin,
  Users,
  Truck,
  Package,
  Plus,
  Edit3,
  XCircle,
  Trash2,
  FileUp,
  RotateCcw,
  ShieldAlert,
  Loader2,
  Search,
  Eye,
} from 'lucide-react';
import {
  HarvestPlanRecord,
  HarvestPlanStatus,
  SolutionDataSnapshot,
  solutionDataService,
} from '../../services/SolutionDataService';
import { usePlatform } from '../../context/PlatformContext';
import { PageHeader } from '../ui/PageHeader';
import { Button } from '../ui/Button';
import { Badge, DemoBadge } from '../ui/Badge';
import { Modal } from '../ui/Modal';
import { SlideOver } from '../ui/SlideOver';
import { EmptyState } from '../ui/EmptyState';
import { DocxImportModal } from './DocxImportModal';

const STATUS_OPTIONS: HarvestPlanStatus[] = [
  'Planned',
  'Climber Assigned',
  'Scheduled',
  'Completed',
  'Cancelled',
];

function toneForHarvestStatus(status: HarvestPlanStatus) {
  switch (status) {
    case 'Completed':
    case 'Scheduled':
      return 'forest' as const;
    case 'Climber Assigned':
      return 'blue' as const;
    case 'Planned':
      return 'amber' as const;
    case 'Cancelled':
      return 'red' as const;
  }
}

export const HarvestPlannerPanel: React.FC = () => {
  const { dataset, notify } = usePlatform();

  const [snapshot, setSnapshot] = useState<SolutionDataSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | HarvestPlanStatus>('All');

  const [selectedPlan, setSelectedPlan] = useState<HarvestPlanRecord | null>(null);
  const [editPlanTarget, setEditPlanTarget] = useState<HarvestPlanRecord | null>(null);
  const [docxOpen, setDocxOpen] = useState(false);

  const [createForm, setCreateForm] = useState({
    farmLocation: '',
    palmCount: '100',
    expectedHarvestDate: new Date().toISOString().slice(0, 10),
    estimatedQuantity: '1400',
    assignedClimberId: '',
    collectionArrangement: 'Farm-gate sorting & gunny sack aggregation (Demo)',
    transportProviderId: '',
    notes: '',
  });

  const [editForm, setEditForm] = useState<{
    farmLocation: string;
    palmCount: string;
    expectedHarvestDate: string;
    estimatedQuantity: string;
    assignedClimberId: string;
    collectionArrangement: string;
    transportProviderId: string;
    harvestStatus: HarvestPlanStatus;
    notes: string;
  }>({
    farmLocation: '',
    palmCount: '',
    expectedHarvestDate: '',
    estimatedQuantity: '',
    assignedClimberId: '',
    collectionArrangement: '',
    transportProviderId: '',
    harvestStatus: 'Planned',
    notes: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const snap = await solutionDataService.loadSnapshot();
      setSnapshot(snap);
      setCreateForm((prev) => ({
        ...prev,
        farmLocation: prev.farmLocation || snap.locations[0]?.name || '',
        assignedClimberId:
          prev.assignedClimberId ||
          snap.climbers.find((c) => c.availability === 'Available')?.id ||
          '',
        transportProviderId:
          prev.transportProviderId ||
          snap.transportProviders.find((t) => t.availabilityStatus === 'Available')?.id ||
          '',
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load harvest plans.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredPlans = useMemo(() => {
    if (!snapshot) return [];
    const q = search.trim().toLowerCase();
    return snapshot.harvestPlans.filter((p) => {
      if (statusFilter !== 'All' && p.harvestStatus !== statusFilter) return false;
      if (
        q &&
        !p.farmLocation.toLowerCase().includes(q) &&
        !p.assignedClimberName.toLowerCase().includes(q) &&
        !p.collectionArrangement.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [snapshot, search, statusFilter]);

  const computeCapacityLabel = (climberId: string, palmCount: number) => {
    const climber = snapshot?.climbers.find((c) => c.id === climberId);
    if (!climber) return 'Pending climber selection';
    if (!climber.dailyCapacityPalms || climber.dailyCapacityPalms <= 0) {
      return `${climber.name} (capacity unspecified)`;
    }
    const estDays = Math.max(1, Math.ceil(palmCount / climber.dailyCapacityPalms));
    return `~${climber.dailyCapacityPalms} palms/day (~${estDays} day${estDays > 1 ? 's' : ''} demo estimate)`;
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!snapshot) return;
    if (!createForm.farmLocation.trim()) {
      notify('Farm location is required', undefined, 'warning');
      return;
    }
    const palms = Number(createForm.palmCount);
    const qty = Number(createForm.estimatedQuantity);
    if (!Number.isFinite(palms) || palms <= 0) {
      notify('Enter a valid number of coconut palms', undefined, 'warning');
      return;
    }

    const climber = snapshot.climbers.find((c) => c.id === createForm.assignedClimberId);
    const transport = snapshot.transportProviders.find(
      (t) => t.id === createForm.transportProviderId
    );

    const updated = await solutionDataService.createHarvestPlan({
      farmLocation: createForm.farmLocation.trim(),
      palmCount: palms,
      expectedHarvestDate: createForm.expectedHarvestDate,
      estimatedQuantity: Number.isFinite(qty) && qty > 0 ? qty : 0,
      assignedClimberId: climber?.id || '',
      assignedClimberName: climber?.name || 'Unassigned (Demo)',
      estimatedHarvestingCapacity: computeCapacityLabel(climber?.id || '', palms),
      collectionArrangement: createForm.collectionArrangement.trim() || 'Not specified',
      transportProviderId: transport?.id || '',
      transportAvailability: transport
        ? `${transport.availabilityStatus} — ${transport.providerName}`
        : 'Pending transport selection',
      harvestStatus: climber ? 'Climber Assigned' : 'Planned',
      notes: createForm.notes.trim(),
      isDemoData: true,
    });

    setSnapshot(updated);
    notify(
      'Demo Harvest Schedule Created',
      `Scheduled for ${createForm.farmLocation.trim()} on ${createForm.expectedHarvestDate}.`,
      'success'
    );
  };

  const openEditModal = (plan: HarvestPlanRecord) => {
    setEditPlanTarget(plan);
    setEditForm({
      farmLocation: plan.farmLocation,
      palmCount: String(plan.palmCount),
      expectedHarvestDate: plan.expectedHarvestDate,
      estimatedQuantity: String(plan.estimatedQuantity),
      assignedClimberId: plan.assignedClimberId,
      collectionArrangement: plan.collectionArrangement,
      transportProviderId: plan.transportProviderId,
      harvestStatus: plan.harvestStatus,
      notes: plan.notes,
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPlanTarget || !snapshot) return;
    const palms = Number(editForm.palmCount) || editPlanTarget.palmCount;
    const qty = Number(editForm.estimatedQuantity) || 0;
    const climber = snapshot.climbers.find((c) => c.id === editForm.assignedClimberId);
    const transport = snapshot.transportProviders.find(
      (t) => t.id === editForm.transportProviderId
    );

    const updated = await solutionDataService.updateHarvestPlan(editPlanTarget.id, {
      farmLocation: editForm.farmLocation.trim(),
      palmCount: palms,
      expectedHarvestDate: editForm.expectedHarvestDate,
      estimatedQuantity: qty,
      assignedClimberId: climber?.id || editPlanTarget.assignedClimberId,
      assignedClimberName: climber?.name || editPlanTarget.assignedClimberName,
      estimatedHarvestingCapacity: climber
        ? computeCapacityLabel(climber.id, palms)
        : editPlanTarget.estimatedHarvestingCapacity,
      collectionArrangement: editForm.collectionArrangement.trim(),
      transportProviderId: transport?.id || editPlanTarget.transportProviderId,
      transportAvailability: transport
        ? `${transport.availabilityStatus} — ${transport.providerName}`
        : editPlanTarget.transportAvailability,
      harvestStatus: editForm.harvestStatus,
      notes: editForm.notes.trim(),
    });
    setSnapshot(updated);
    if (selectedPlan?.id === editPlanTarget.id) {
      setSelectedPlan(updated.harvestPlans.find((h) => h.id === editPlanTarget.id) || null);
    }
    setEditPlanTarget(null);
    notify('Harvest schedule updated', undefined, 'success');
  };

  const handleCancelPlan = async (plan: HarvestPlanRecord) => {
    const updated = await solutionDataService.updateHarvestPlan(plan.id, {
      harvestStatus: 'Cancelled',
    });
    setSnapshot(updated);
    if (selectedPlan?.id === plan.id) {
      setSelectedPlan(updated.harvestPlans.find((h) => h.id === plan.id) || null);
    }
    notify('Demo harvest schedule cancelled', undefined, 'warning');
  };

  const handleDeletePlan = async (id: string) => {
    const updated = await solutionDataService.deleteHarvestPlan(id);
    setSnapshot(updated);
    if (selectedPlan?.id === id) setSelectedPlan(null);
    notify('Schedule removed', undefined, 'warning');
  };

  const handleResetSeed = async () => {
    const fresh = await solutionDataService.resetToSeedMockData();
    setSnapshot(fresh);
    setSelectedPlan(null);
    notify('Mock data reset', 'Restored schedules from mock-data/*.json.', 'info');
  };

  const availableClimbers = snapshot?.climbers.filter((c) => c.availability === 'Available') || [];
  const availableTransport =
    snapshot?.transportProviders.filter((t) => t.availabilityStatus === 'Available') || [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Harvest Planner"
        subtitle="Interactive farm harvest scheduling prototype connecting palms, climber capacity, collection, and transport availability."
        showDemoTag
        demoLabel="MOCK SCHEDULING PROTOTYPE"
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setDocxOpen(true)}>
              <FileUp className="w-3.5 h-3.5 text-[#1B4D3E]" />
              Import .docx
            </Button>
            <Button variant="secondary" size="sm" onClick={handleResetSeed}>
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Mock Data
            </Button>
          </>
        }
      />

      {/* Explicit Demo Notice */}
      <div className="bg-[#FDF9EE] border border-[#E6DCB8] rounded-md px-4 py-2.5 flex items-start sm:items-center gap-2.5 text-xs text-[#6B5010]">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#8A5A00]" />
        <span>
          <strong>Demonstration Data Only:</strong> Climber availability, harvesting capacity estimates, collection plans, and transport availability are mock demonstration records from <code className="font-mono">mock-data/</code> — this prototype does not connect to live farmer, worker, or transport databases.
        </span>
      </div>

      {/* Top Grid: Create Mock Harvest Schedule Form + Resource Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <form
          onSubmit={handleCreateSchedule}
          className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-md p-4 space-y-3.5 text-xs"
        >
          <div className="flex items-center justify-between border-b border-[#F0EEE8] pb-2.5">
            <div>
              <h2 className="text-[14px] font-semibold text-[#1A1D1B]">
                Create Harvest Schedule (Demo)
              </h2>
              <p className="text-[11.5px] text-[#5B625D]">
                Enter farm details to generate and store a demonstration harvest plan.
              </p>
            </div>
            <DemoBadge label="DEMO FORM" show={dataset.settings.showDemoBadges} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Farm Location *</label>
              <input
                type="text"
                required
                list="coconut-demo-locations"
                value={createForm.farmLocation}
                onChange={(e) => setCreateForm({ ...createForm, farmLocation: e.target.value })}
                placeholder="Enter farm or cluster location"
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
              <datalist id="coconut-demo-locations">
                {snapshot?.locations.map((loc) => (
                  <option key={loc.id} value={loc.name} />
                ))}
              </datalist>
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Expected Harvest Date *</label>
              <input
                type="date"
                required
                value={createForm.expectedHarvestDate}
                onChange={(e) =>
                  setCreateForm({ ...createForm, expectedHarvestDate: e.target.value })
                }
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Approx. Number of Coconut Palms *
              </label>
              <input
                type="number"
                min={1}
                required
                value={createForm.palmCount}
                onChange={(e) => setCreateForm({ ...createForm, palmCount: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Estimated Quantity (Coconuts)
              </label>
              <input
                type="number"
                min={0}
                value={createForm.estimatedQuantity}
                onChange={(e) =>
                  setCreateForm({ ...createForm, estimatedQuantity: e.target.value })
                }
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Assign Climber (Mock Pool)
              </label>
              <select
                value={createForm.assignedClimberId}
                onChange={(e) =>
                  setCreateForm({ ...createForm, assignedClimberId: e.target.value })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                <option value="">Unassigned</option>
                {snapshot?.climbers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.availability})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Transport Provider (Mock Pool)
              </label>
              <select
                value={createForm.transportProviderId}
                onChange={(e) =>
                  setCreateForm({ ...createForm, transportProviderId: e.target.value })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                <option value="">Pending transport</option>
                {snapshot?.transportProviders.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.providerName} ({t.availabilityStatus})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Collection Arrangement</label>
            <input
              type="text"
              value={createForm.collectionArrangement}
              onChange={(e) =>
                setCreateForm({ ...createForm, collectionArrangement: e.target.value })
              }
              className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] text-[#5B625D]">
              Est. capacity: {computeCapacityLabel(createForm.assignedClimberId, Number(createForm.palmCount) || 0)}
            </span>
            <Button variant="primary" size="sm" type="submit">
              <Plus className="w-3.5 h-3.5" />
              Create Harvest Schedule
            </Button>
          </div>
        </form>

        {/* Right: Mock Resource Availability Summary */}
        <div className="lg:col-span-5 space-y-4">
          <div className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-[#1A1D1B]">
                <Users className="w-4 h-4 text-[#1B4D3E]" />
                Available Climbers (Demo Pool)
              </div>
              <Badge tone="forest">{availableClimbers.length} Available</Badge>
            </div>
            <div className="space-y-1.5">
              {availableClimbers.slice(0, 3).map((c) => (
                <div
                  key={c.id}
                  className="p-2 rounded bg-[#FAF9F6] border border-[#E2DFD7] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#1A1D1B] truncate">{c.name}</div>
                    <div className="text-[11px] text-[#5B625D] truncate">{c.location}</div>
                  </div>
                  <span className="font-mono text-[11px] text-[#1B4D3E] shrink-0">
                    ~{c.dailyCapacityPalms || '?'}/day
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 font-semibold text-[#1A1D1B]">
                <Truck className="w-4 h-4 text-[#1B4D3E]" />
                Transportation Availability (Demo Pool)
              </div>
              <Badge tone="forest">{availableTransport.length} Available</Badge>
            </div>
            <div className="space-y-1.5">
              {snapshot?.transportProviders.map((t) => (
                <div
                  key={t.id}
                  className="p-2 rounded bg-[#FAF9F6] border border-[#E2DFD7] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[#1A1D1B] truncate">{t.providerName}</div>
                    <div className="text-[11px] text-[#5B625D] truncate">
                      {t.vehicleType} · {t.capacityNote}
                    </div>
                  </div>
                  <Badge
                    tone={
                      t.availabilityStatus === 'Available'
                        ? 'forest'
                        : t.availabilityStatus === 'Limited'
                          ? 'amber'
                          : 'red'
                    }
                  >
                    {t.availabilityStatus}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Filters & Upcoming Harvest Schedules */}
      <div className="bg-white border border-[#E2DFD7] rounded-md p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-[#7C837E] absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter schedules by farm location or climber..."
            className="w-full h-8 pl-8 pr-2.5 text-xs rounded border border-[#E2DFD7] outline-none"
          />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap">
          {(['All', ...STATUS_OPTIONS] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-2.5 py-1 rounded text-xs border cursor-pointer ${
                statusFilter === st
                  ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                  : 'bg-[#FAF9F6] text-[#3F4541] border-[#E2DFD7]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-[#E2DFD7] rounded-md p-8 text-center text-xs text-[#5B625D] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#1B4D3E]" />
          Loading harvest schedules...
        </div>
      ) : error ? (
        <div className="bg-[#FDF0EF] border border-[#ECC7C5] rounded-md p-4 text-xs text-[#9E2A2B]">
          {error}
        </div>
      ) : filteredPlans.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-4 h-4" />}
          title="No harvest schedules match your filter"
          description="Create a demonstration harvest schedule above or clear your search/status filters."
        />
      ) : (
        <div className="bg-white border border-[#E2DFD7] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FAF9F6] border-b border-[#E2DFD7] text-[11px] font-semibold uppercase tracking-wider text-[#5B625D]">
                  <th className="py-2.5 px-3.5">Farm Location</th>
                  <th className="py-2.5 px-3.5">Date & Volume (Demo)</th>
                  <th className="py-2.5 px-3.5">Climber & Capacity</th>
                  <th className="py-2.5 px-3.5">Collection & Transport</th>
                  <th className="py-2.5 px-3.5">Status</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EEE8] text-xs">
                {filteredPlans.map((plan) => (
                  <tr
                    key={plan.id}
                    onClick={() => setSelectedPlan(plan)}
                    className="hover:bg-[#FAF9F6] cursor-pointer align-top"
                  >
                    <td className="py-3 px-3.5">
                      <div className="font-medium text-[#1A1D1B] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#1B4D3E] shrink-0" />
                        {plan.farmLocation}
                      </div>
                      <div className="mt-1">
                        <DemoBadge label="DEMO SCHEDULE" show={dataset.settings.showDemoBadges} />
                      </div>
                    </td>
                    <td className="py-3 px-3.5 font-mono text-[11.5px] text-[#3F4541]">
                      <div>{plan.expectedHarvestDate || 'Date missing'}</div>
                      <div className="text-[#5B625D]">
                        {plan.palmCount} palms · {plan.estimatedQuantity.toLocaleString()} nuts
                      </div>
                    </td>
                    <td className="py-3 px-3.5 text-[#3F4541] max-w-xs">
                      <div className="font-medium text-[#1A1D1B]">{plan.assignedClimberName}</div>
                      <div className="text-[11px] text-[#5B625D]">{plan.estimatedHarvestingCapacity}</div>
                    </td>
                    <td className="py-3 px-3.5 text-[#3F4541] max-w-xs">
                      <div className="flex items-center gap-1">
                        <Package className="w-3 h-3 text-[#5B625D] shrink-0" />
                        <span className="truncate">{plan.collectionArrangement}</span>
                      </div>
                      <div className="flex items-center gap-1 text-[11px] text-[#5B625D] mt-0.5">
                        <Truck className="w-3 h-3 shrink-0" />
                        <span className="truncate">{plan.transportAvailability}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3.5">
                      <Badge tone={toneForHarvestStatus(plan.harvestStatus)}>
                        {plan.harvestStatus}
                      </Badge>
                    </td>
                    <td
                      className="py-3 px-3.5 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => setSelectedPlan(plan)}
                        className="p-1.5 text-[#5B625D] hover:text-[#1B4D3E] hover:bg-[#F3F1EB] rounded cursor-pointer"
                        title="View harvest plan"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(plan)}
                        className="p-1.5 text-[#5B625D] hover:text-[#1A1D1B] hover:bg-[#F3F1EB] rounded cursor-pointer ml-1"
                        title="Edit schedule"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      {plan.harvestStatus !== 'Cancelled' && (
                        <button
                          type="button"
                          onClick={() => handleCancelPlan(plan)}
                          className="p-1.5 text-[#5B625D] hover:text-[#9E2A2B] hover:bg-[#FDF0EF] rounded cursor-pointer ml-1"
                          title="Cancel schedule"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDeletePlan(plan.id)}
                        className="p-1.5 text-[#5B625D] hover:text-[#9E2A2B] hover:bg-[#FDF0EF] rounded cursor-pointer ml-1"
                        title="Delete schedule"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Harvest Plan Detail Drawer */}
      <SlideOver
        open={!!selectedPlan}
        onClose={() => setSelectedPlan(null)}
        title={selectedPlan?.farmLocation || ''}
        subtitle={
          selectedPlan
            ? `Scheduled: ${selectedPlan.expectedHarvestDate} · ${selectedPlan.palmCount} palms`
            : ''
        }
        badge={
          selectedPlan && (
            <Badge tone={toneForHarvestStatus(selectedPlan.harvestStatus)}>
              {selectedPlan.harvestStatus}
            </Badge>
          )
        }
        footer={
          selectedPlan && (
            <>
              {selectedPlan.harvestStatus !== 'Cancelled' && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => handleCancelPlan(selectedPlan)}
                >
                  Cancel Schedule
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={() => openEditModal(selectedPlan)}>
                Edit Schedule
              </Button>
            </>
          )
        }
      >
        {selectedPlan && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded bg-[#FDF9EE] border border-[#E6DCB8] text-[#6B5010]">
              Demonstration harvest plan — quantities, capacity, and transport status are illustrative mock records.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <div className="text-[#5B625D]">Palm Count (Demo)</div>
                <div className="font-mono font-semibold text-[#1A1D1B] mt-0.5">
                  {selectedPlan.palmCount} palms
                </div>
              </div>
              <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <div className="text-[#5B625D]">Est. Quantity (Demo)</div>
                <div className="font-mono font-semibold text-[#1A1D1B] mt-0.5">
                  {selectedPlan.estimatedQuantity.toLocaleString()} coconuts
                </div>
              </div>
            </div>
            <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
              <div className="text-[#5B625D]">Service Provider & Harvesting Capacity</div>
              <div className="font-medium text-[#1A1D1B] mt-0.5">
                {selectedPlan.assignedClimberName}
              </div>
              <div className="text-[#5B625D] mt-0.5">{selectedPlan.estimatedHarvestingCapacity}</div>
            </div>
            <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
              <div className="text-[#5B625D]">Collection Arrangement</div>
              <div className="text-[#1A1D1B] mt-0.5">{selectedPlan.collectionArrangement}</div>
            </div>
            <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
              <div className="text-[#5B625D]">Transportation Availability</div>
              <div className="text-[#1A1D1B] mt-0.5">{selectedPlan.transportAvailability}</div>
            </div>
          </div>
        )}
      </SlideOver>

      {/* Edit Harvest Schedule Modal */}
      <Modal
        open={!!editPlanTarget}
        onClose={() => setEditPlanTarget(null)}
        title="Edit Harvest Schedule (Demo)"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditPlanTarget(null)}>
              Close
            </Button>
            <Button variant="primary" onClick={handleSaveEdit}>
              Save Schedule Changes
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveEdit} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Farm Location</label>
              <input
                type="text"
                value={editForm.farmLocation}
                onChange={(e) => setEditForm({ ...editForm, farmLocation: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Expected Harvest Date</label>
              <input
                type="date"
                value={editForm.expectedHarvestDate}
                onChange={(e) =>
                  setEditForm({ ...editForm, expectedHarvestDate: e.target.value })
                }
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Palms</label>
              <input
                type="number"
                value={editForm.palmCount}
                onChange={(e) => setEditForm({ ...editForm, palmCount: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Est. Coconuts</label>
              <input
                type="number"
                value={editForm.estimatedQuantity}
                onChange={(e) => setEditForm({ ...editForm, estimatedQuantity: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Harvest Status</label>
              <select
                value={editForm.harvestStatus}
                onChange={(e) =>
                  setEditForm({ ...editForm, harvestStatus: e.target.value as HarvestPlanStatus })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                {STATUS_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Assigned Climber</label>
              <select
                value={editForm.assignedClimberId}
                onChange={(e) => setEditForm({ ...editForm, assignedClimberId: e.target.value })}
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                <option value="">Keep current</option>
                {snapshot?.climbers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.availability})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Transport Provider</label>
              <select
                value={editForm.transportProviderId}
                onChange={(e) => setEditForm({ ...editForm, transportProviderId: e.target.value })}
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                <option value="">Keep current</option>
                {snapshot?.transportProviders.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.providerName} ({t.availabilityStatus})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Collection Arrangement</label>
            <input
              type="text"
              value={editForm.collectionArrangement}
              onChange={(e) =>
                setEditForm({ ...editForm, collectionArrangement: e.target.value })
              }
              className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
            />
          </div>
        </form>
      </Modal>

      {/* DOCX Import Modal */}
      {snapshot && (
        <DocxImportModal
          open={docxOpen}
          onClose={() => setDocxOpen(false)}
          snapshot={snapshot}
          focusType="harvest-planner"
          onConfirmImport={async (nextSnapshot, summary) => {
            const saved = await solutionDataService.saveSnapshot(nextSnapshot);
            setSnapshot(saved);
            notify(
              'Word Document Imported',
              `Added ${summary.plansAdded} schedule(s), updated ${summary.plansUpdated}, added ${summary.climbersAdded} climber(s).`,
              'success'
            );
          }}
        />
      )}
    </div>
  );
};
