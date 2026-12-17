import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Phone,
  MapPin,
  CalendarCheck,
  Wrench,
  Clock,
  Plus,
  Edit3,
  Trash2,
  FileUp,
  RotateCcw,
  CheckCircle2,
  ShieldAlert,
  Loader2,
  Eye,
} from 'lucide-react';
import {
  ClimberAvailability,
  ClimberBookingRequest,
  ClimberProviderRecord,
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

const AVAILABILITY_FILTERS: Array<'All' | ClimberAvailability> = [
  'All',
  'Available',
  'Limited',
  'Booked',
  'On Leave',
];

function badgeToneForAvailability(status: ClimberAvailability) {
  switch (status) {
    case 'Available':
      return 'forest' as const;
    case 'Limited':
      return 'amber' as const;
    case 'Booked':
    case 'On Leave':
      return 'red' as const;
  }
}

export const CoconutClimberPanel: React.FC = () => {
  const { dataset, notify } = usePlatform();

  const [snapshot, setSnapshot] = useState<SolutionDataSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [locationSearch, setLocationSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | ClimberAvailability>('All');

  const [selectedProvider, setSelectedProvider] = useState<ClimberProviderRecord | null>(null);
  const [bookingTarget, setBookingTarget] = useState<ClimberProviderRecord | null>(null);
  const [latestBooking, setLatestBooking] = useState<ClimberBookingRequest | null>(null);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingProvider, setEditingProvider] = useState<ClimberProviderRecord | null>(null);
  const [docxOpen, setDocxOpen] = useState(false);

  const [bookingForm, setBookingForm] = useState({
    farmLocation: '',
    requestedDate: new Date().toISOString().slice(0, 10),
    palmCount: 50,
    notes: '',
  });

  const [providerForm, setProviderForm] = useState<{
    name: string;
    location: string;
    contactNumber: string;
    availability: ClimberAvailability;
    availabilitySchedule: string;
    serviceType: string;
    experience: string;
    approximateCharge: string;
    dailyCapacityPalms: string;
    notes: string;
  }>({
    name: '',
    location: '',
    contactNumber: '+91-00000-00000 (Demo)',
    availability: 'Available',
    availabilitySchedule: '',
    serviceType: '',
    experience: '',
    approximateCharge: 'Illustrative demo rate (not verified)',
    dailyCapacityPalms: '30',
    notes: '',
  });

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const snap = await solutionDataService.loadSnapshot();
      setSnapshot(snap);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load climber records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredClimbers = useMemo(() => {
    if (!snapshot) return [];
    const q = locationSearch.trim().toLowerCase();
    return snapshot.climbers.filter((c) => {
      if (availabilityFilter !== 'All' && c.availability !== availabilityFilter) return false;
      if (
        q &&
        !c.location.toLowerCase().includes(q) &&
        !c.name.toLowerCase().includes(q) &&
        !c.serviceType.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [snapshot, locationSearch, availabilityFilter]);

  const openBookingModal = (provider: ClimberProviderRecord) => {
    setBookingTarget(provider);
    setBookingForm({
      farmLocation: provider.location,
      requestedDate: new Date().toISOString().slice(0, 10),
      palmCount: 50,
      notes: '',
    });
  };

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingTarget) return;
    if (!bookingForm.farmLocation.trim()) {
      notify('Farm location required', undefined, 'warning');
      return;
    }

    const { snapshot: updated, booking } = await solutionDataService.createDemoBooking({
      climberId: bookingTarget.id,
      climberName: bookingTarget.name,
      farmLocation: bookingForm.farmLocation.trim(),
      requestedDate: bookingForm.requestedDate,
      palmCount: Number(bookingForm.palmCount) || 1,
      notes: bookingForm.notes.trim(),
    });
    setSnapshot(updated);
    setLatestBooking(booking);
    setBookingTarget(null);
    notify(
      'Demo Booking Confirmed',
      `Simulated service request ${booking.id} logged locally (not a live dispatch).`,
      'success'
    );
  };

  const openAddProvider = () => {
    setEditingProvider(null);
    setProviderForm({
      name: '',
      location: snapshot?.locations[0]?.name || '',
      contactNumber: '+91-00000-00000 (Demo)',
      availability: 'Available',
      availabilitySchedule: 'Mon–Sat, 6:30 AM – 2:30 PM (Demo)',
      serviceType: 'Mechanical Climber',
      experience: '3 years (Demo placeholder)',
      approximateCharge: 'Illustrative demo rate (not verified)',
      dailyCapacityPalms: '30',
      notes: '',
    });
    setEditModalOpen(true);
  };

  const openEditProvider = (p: ClimberProviderRecord) => {
    setEditingProvider(p);
    setProviderForm({
      name: p.name,
      location: p.location,
      contactNumber: p.contactNumber,
      availability: p.availability,
      availabilitySchedule: p.availabilitySchedule,
      serviceType: p.serviceType,
      experience: p.experience,
      approximateCharge: p.approximateCharge,
      dailyCapacityPalms: p.dailyCapacityPalms ? String(p.dailyCapacityPalms) : '',
      notes: p.notes,
    });
    setEditModalOpen(true);
  };

  const handleSaveProvider = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!providerForm.name.trim() || !providerForm.location.trim()) {
      notify('Name and location are required', undefined, 'warning');
      return;
    }
    const updated = await solutionDataService.upsertClimber({
      id: editingProvider?.id,
      name: providerForm.name.trim(),
      location: providerForm.location.trim(),
      contactNumber: providerForm.contactNumber.trim() || 'Demo contact pending',
      availability: providerForm.availability,
      availabilitySchedule: providerForm.availabilitySchedule.trim(),
      serviceType: providerForm.serviceType.trim(),
      experience: providerForm.experience.trim(),
      approximateCharge: providerForm.approximateCharge.trim(),
      dailyCapacityPalms: providerForm.dailyCapacityPalms
        ? Number(providerForm.dailyCapacityPalms)
        : null,
      notes: providerForm.notes.trim(),
      isDemoData: true,
    });
    setSnapshot(updated);
    if (selectedProvider && editingProvider && selectedProvider.id === editingProvider.id) {
      setSelectedProvider(updated.climbers.find((c) => c.id === editingProvider.id) || null);
    }
    setEditModalOpen(false);
    notify(
      editingProvider ? 'Provider record updated' : 'Provider record added',
      'Saved to configurable mock data store (localStorage).',
      'success'
    );
  };

  const handleDeleteProvider = async (id: string) => {
    const updated = await solutionDataService.deleteClimber(id);
    setSnapshot(updated);
    if (selectedProvider?.id === id) setSelectedProvider(null);
    notify('Provider record deleted', undefined, 'warning');
  };

  const handleResetSeed = async () => {
    const fresh = await solutionDataService.resetToSeedMockData();
    setSnapshot(fresh);
    setLatestBooking(null);
    setSelectedProvider(null);
    notify('Mock data reset', 'Restored records from mock-data/*.json.', 'info');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Coconut Climber"
        subtitle="Interactive climber & harvesting service directory prototype for matching farm owners with climbing teams."
        showDemoTag
        demoLabel="MOCK SERVICE PROTOTYPE"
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
            <Button variant="primary" size="sm" onClick={openAddProvider}>
              <Plus className="w-3.5 h-3.5" />
              Add Provider (Demo)
            </Button>
          </>
        }
      />

      {/* Explicit Fictional / Demo Disclaimer */}
      <div className="bg-[#FDF9EE] border border-[#E6DCB8] rounded-md px-4 py-2.5 flex items-start sm:items-center justify-between gap-3 text-xs text-[#6B5010]">
        <div className="flex items-start sm:items-center gap-2.5">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 sm:mt-0 text-[#8A5A00]" />
          <span>
            <strong>Demonstration Data Only:</strong> All worker names, fictional <code className="font-mono">+91-00000-XXXXX</code> phone numbers, availability, and illustrative charges come from <code className="font-mono">mock-data/climbers.json</code> and do not represent real people, businesses, or live availability.
          </span>
        </div>
        <span className="font-mono text-[11px] shrink-0">
          {snapshot?.climbers.length || 0} providers
        </span>
      </div>

      {/* Latest Demo Booking Confirmation Banner */}
      {latestBooking && (
        <div className="bg-[#EAF2EE] border border-[#C4D9CE] rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-[#1B4D3E] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold text-[#1B4D3E] flex items-center gap-2 flex-wrap">
                <span>Demo Service Request Confirmed ({latestBooking.id})</span>
                <DemoBadge label="SIMULATED BOOKING" show />
              </div>
              <p className="text-[#1A1D1B] mt-1">
                Provider: <strong>{latestBooking.climberName}</strong> · Farm:{' '}
                <strong>{latestBooking.farmLocation}</strong> · Date:{' '}
                <span className="font-mono">{latestBooking.requestedDate}</span> · Palms:{' '}
                <span className="font-mono">{latestBooking.palmCount}</span>
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setLatestBooking(null)}>
            Dismiss
          </Button>
        </div>
      )}

      {/* Search & Availability Filters */}
      <div className="bg-white border border-[#E2DFD7] rounded-md p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-[#7C837E] absolute left-2.5 top-2.5" />
          <input
            type="text"
            value={locationSearch}
            onChange={(e) => setLocationSearch(e.target.value)}
            placeholder="Search by location, provider name, or service type..."
            aria-label="Search climbers by location"
            className="w-full h-8 pl-8 pr-2.5 text-xs rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs text-[#5B625D] mr-1">Availability:</span>
          {AVAILABILITY_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setAvailabilityFilter(status)}
              className={`px-2.5 py-1 rounded text-xs border cursor-pointer transition-colors ${
                availabilityFilter === status
                  ? 'bg-[#1B4D3E] text-white border-[#1B4D3E]'
                  : 'bg-[#FAF9F6] text-[#3F4541] border-[#E2DFD7] hover:bg-[#F3F1EB]'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Loading / Error / Empty / Provider Cards */}
      {loading ? (
        <div className="bg-white border border-[#E2DFD7] rounded-md p-8 text-center text-xs text-[#5B625D] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[#1B4D3E]" />
          Loading climber directory...
        </div>
      ) : error ? (
        <div className="bg-[#FDF0EF] border border-[#ECC7C5] rounded-md p-4 text-xs text-[#9E2A2B]">
          {error}
        </div>
      ) : filteredClimbers.length === 0 ? (
        <EmptyState
          icon={<Search className="w-4 h-4" />}
          title="No matching climber providers"
          description="Try clearing the location search or switching availability filters, or add a demonstration provider record."
          action={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setLocationSearch('');
                setAvailabilityFilter('All');
              }}
            >
              Clear Filters
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredClimbers.map((provider) => (
            <div
              key={provider.id}
              className="bg-white border border-[#E2DFD7] rounded-md p-4 flex flex-col justify-between space-y-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge tone={badgeToneForAvailability(provider.availability)}>
                      {provider.availability}
                    </Badge>
                    <DemoBadge label="DEMO RECORD" show={dataset.settings.showDemoBadges} />
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditProvider(provider)}
                      className="p-1 text-[#5B625D] hover:text-[#1A1D1B] hover:bg-[#F3F1EB] rounded cursor-pointer"
                      title="Edit provider"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProvider(provider.id)}
                      className="p-1 text-[#5B625D] hover:text-[#9E2A2B] hover:bg-[#FDF0EF] rounded cursor-pointer"
                      title="Delete provider"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-[14px] font-semibold text-[#1A1D1B]">{provider.name}</h3>
                  <div className="flex items-center gap-1.5 text-xs text-[#5B625D] mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#1B4D3E] shrink-0" />
                    <span>{provider.location}</span>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-[#F0EEE8] text-xs text-[#3F4541]">
                  <div className="flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-[#5B625D] shrink-0" />
                    <span className="font-mono text-[11.5px]">{provider.contactNumber}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Wrench className="w-3.5 h-3.5 text-[#5B625D] shrink-0" />
                    <span>{provider.serviceType}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#5B625D] shrink-0" />
                    <span>
                      Exp: {provider.experience} · {provider.availabilitySchedule}
                    </span>
                  </div>
                </div>

                <div className="p-2 rounded bg-[#FAF9F6] border border-[#E2DFD7] text-[11px] text-[#5B625D]">
                  <strong className="text-[#1A1D1B]">Approx. Charge:</strong>{' '}
                  {provider.approximateCharge}
                </div>
              </div>

              <div className="pt-2 border-t border-[#F0EEE8] flex items-center justify-between gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setSelectedProvider(provider)}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Details
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => openBookingModal(provider)}
                >
                  <CalendarCheck className="w-3.5 h-3.5" />
                  Book Service (Demo)
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Demo Booking History */}
      {snapshot && snapshot.bookings.length > 0 && (
        <div className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-[#1A1D1B]">
              Demo Service Requests ({snapshot.bookings.length})
            </h3>
            <DemoBadge label="LOCAL DEMO LOG" show />
          </div>
          <div className="divide-y divide-[#F0EEE8] text-xs">
            {snapshot.bookings.map((b) => (
              <div key={b.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-medium text-[#1A1D1B]">{b.climberName}</span>
                  <span className="text-[#5B625D]"> · {b.farmLocation} · {b.palmCount} palms</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] text-[#5B625D]">{b.requestedDate}</span>
                  <Badge tone="forest">{b.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Provider Details Drawer */}
      <SlideOver
        open={!!selectedProvider}
        onClose={() => setSelectedProvider(null)}
        title={selectedProvider?.name || ''}
        subtitle={selectedProvider?.location}
        badge={
          selectedProvider && (
            <Badge tone={badgeToneForAvailability(selectedProvider.availability)}>
              {selectedProvider.availability}
            </Badge>
          )
        }
        footer={
          selectedProvider && (
            <>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  const p = selectedProvider;
                  setSelectedProvider(null);
                  openEditProvider(p);
                }}
              >
                Edit Record
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const p = selectedProvider;
                  setSelectedProvider(null);
                  openBookingModal(p);
                }}
              >
                Book Service (Demo)
              </Button>
            </>
          )
        }
      >
        {selectedProvider && (
          <div className="space-y-4 text-xs">
            <div className="p-3 rounded bg-[#FDF9EE] border border-[#E6DCB8] text-[#6B5010]">
              Fictional demonstration record — contact number and charges are illustrative placeholders.
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <div className="text-[#5B625D]">Contact (Demo)</div>
                <div className="font-mono font-medium text-[#1A1D1B] mt-0.5">
                  {selectedProvider.contactNumber}
                </div>
              </div>
              <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <div className="text-[#5B625D]">Experience (Demo)</div>
                <div className="font-medium text-[#1A1D1B] mt-0.5">
                  {selectedProvider.experience}
                </div>
              </div>
            </div>
            <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
              <div className="text-[#5B625D]">Service Type</div>
              <div className="font-medium text-[#1A1D1B] mt-0.5">
                {selectedProvider.serviceType}
              </div>
            </div>
            <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
              <div className="text-[#5B625D]">Schedule & Daily Capacity (Demo)</div>
              <div className="text-[#1A1D1B] mt-0.5">
                {selectedProvider.availabilitySchedule} ·{' '}
                {selectedProvider.dailyCapacityPalms
                  ? `~${selectedProvider.dailyCapacityPalms} palms/day`
                  : 'Capacity not specified'}
              </div>
            </div>
            <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
              <div className="text-[#5B625D]">Approximate Charge (Illustrative)</div>
              <div className="text-[#1A1D1B] mt-0.5">{selectedProvider.approximateCharge}</div>
            </div>
            <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
              <div className="text-[#5B625D]">Notes</div>
              <div className="text-[#1A1D1B] mt-0.5 leading-relaxed">
                {selectedProvider.notes || 'None'}
              </div>
            </div>
          </div>
        )}
      </SlideOver>

      {/* Mock Booking Modal */}
      <Modal
        open={!!bookingTarget}
        onClose={() => setBookingTarget(null)}
        title={`Request Coconut Climber (Demo): ${bookingTarget?.name || ''}`}
        subtitle="Creates a simulated local booking confirmation. Does not contact any real person."
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setBookingTarget(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleConfirmBooking}>
              Confirm Demo Booking
            </Button>
          </>
        }
      >
        <form onSubmit={handleConfirmBooking} className="space-y-3.5 text-xs">
          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Farm Location *</label>
            <input
              type="text"
              required
              value={bookingForm.farmLocation}
              onChange={(e) => setBookingForm({ ...bookingForm, farmLocation: e.target.value })}
              className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Requested Date</label>
              <input
                type="date"
                value={bookingForm.requestedDate}
                onChange={(e) => setBookingForm({ ...bookingForm, requestedDate: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Approx. Palms</label>
              <input
                type="number"
                min={1}
                value={bookingForm.palmCount}
                onChange={(e) =>
                  setBookingForm({ ...bookingForm, palmCount: Number(e.target.value) })
                }
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Notes</label>
            <textarea
              rows={2}
              value={bookingForm.notes}
              onChange={(e) => setBookingForm({ ...bookingForm, notes: e.target.value })}
              placeholder="Optional access or crop notes..."
              className="w-full p-2.5 rounded border border-[#E2DFD7] outline-none"
            />
          </div>
        </form>
      </Modal>

      {/* Manual Add / Edit Provider Modal */}
      <Modal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        title={editingProvider ? 'Edit Climber Provider (Demo)' : 'Add Climber Provider (Demo)'}
        subtitle="Changes persist in localStorage without modifying React source code."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveProvider}>
              Save Provider Record
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveProvider} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Provider / Worker Name *</label>
              <input
                type="text"
                required
                value={providerForm.name}
                onChange={(e) => setProviderForm({ ...providerForm, name: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Location *</label>
              <input
                type="text"
                required
                value={providerForm.location}
                onChange={(e) => setProviderForm({ ...providerForm, location: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Contact (Demo)</label>
              <input
                type="text"
                value={providerForm.contactNumber}
                onChange={(e) =>
                  setProviderForm({ ...providerForm, contactNumber: e.target.value })
                }
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Availability</label>
              <select
                value={providerForm.availability}
                onChange={(e) =>
                  setProviderForm({
                    ...providerForm,
                    availability: e.target.value as ClimberAvailability,
                  })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                <option value="Available">Available</option>
                <option value="Limited">Limited</option>
                <option value="Booked">Booked</option>
                <option value="On Leave">On Leave</option>
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Daily Palms (Est.)</label>
              <input
                type="number"
                value={providerForm.dailyCapacityPalms}
                onChange={(e) =>
                  setProviderForm({ ...providerForm, dailyCapacityPalms: e.target.value })
                }
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] font-mono outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Service Type</label>
              <input
                type="text"
                value={providerForm.serviceType}
                onChange={(e) =>
                  setProviderForm({ ...providerForm, serviceType: e.target.value })
                }
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Experience</label>
              <input
                type="text"
                value={providerForm.experience}
                onChange={(e) => setProviderForm({ ...providerForm, experience: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Approximate Charge (Illustrative)
              </label>
              <input
                type="text"
                value={providerForm.approximateCharge}
                onChange={(e) =>
                  setProviderForm({ ...providerForm, approximateCharge: e.target.value })
                }
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Schedule Window</label>
              <input
                type="text"
                value={providerForm.availabilitySchedule}
                onChange={(e) =>
                  setProviderForm({ ...providerForm, availabilitySchedule: e.target.value })
                }
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
          </div>
        </form>
      </Modal>

      {/* DOCX Import Modal */}
      {snapshot && (
        <DocxImportModal
          open={docxOpen}
          onClose={() => setDocxOpen(false)}
          snapshot={snapshot}
          focusType="climber"
          onConfirmImport={async (nextSnapshot, summary) => {
            const saved = await solutionDataService.saveSnapshot(nextSnapshot);
            setSnapshot(saved);
            notify(
              'Word Document Imported',
              `Added ${summary.climbersAdded} climber(s), updated ${summary.climbersUpdated}, added ${summary.plansAdded} harvest plan(s).`,
              'success'
            );
          }}
        />
      )}
    </div>
  );
};
