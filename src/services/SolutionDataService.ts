import climbersSeed from '../../mock-data/climbers.json';
import harvestPlansSeed from '../../mock-data/harvest-plans.json';
import transportSeed from '../../mock-data/transport-providers.json';
import locationsSeed from '../../mock-data/locations.json';

export type ClimberAvailability = 'Available' | 'Limited' | 'Booked' | 'On Leave';

export interface ClimberProviderRecord {
  id: string;
  name: string;
  location: string;
  contactNumber: string;
  availability: ClimberAvailability;
  availabilitySchedule: string;
  serviceType: string;
  experience: string;
  approximateCharge: string;
  dailyCapacityPalms: number | null;
  notes: string;
  isDemoData: boolean;
}

export interface ClimberBookingRequest {
  id: string;
  climberId: string;
  climberName: string;
  farmLocation: string;
  requestedDate: string;
  palmCount: number;
  notes: string;
  status: 'Demo Booking Confirmed';
  createdAt: string;
  isDemoData: true;
}

export type HarvestPlanStatus =
  | 'Planned'
  | 'Climber Assigned'
  | 'Scheduled'
  | 'Completed'
  | 'Cancelled';

export interface HarvestPlanRecord {
  id: string;
  farmLocation: string;
  palmCount: number;
  expectedHarvestDate: string;
  estimatedQuantity: number;
  assignedClimberId: string;
  assignedClimberName: string;
  estimatedHarvestingCapacity: string;
  collectionArrangement: string;
  transportProviderId: string;
  transportAvailability: string;
  harvestStatus: HarvestPlanStatus;
  notes: string;
  createdAt: string;
  updatedAt: string;
  isDemoData: boolean;
}

export interface TransportProviderRecord {
  id: string;
  providerName: string;
  vehicleType: string;
  location: string;
  capacityNote: string;
  availabilityStatus: 'Available' | 'Limited' | 'Unavailable';
  contactNumber: string;
  isDemoData: boolean;
}

export interface LocationClusterRecord {
  id: string;
  name: string;
  district: string;
  state: string;
  isDemoData: boolean;
}

export interface SolutionDataSnapshot {
  version: number;
  dataSourceMode: 'MOCK_JSON_LOCAL' | 'SPRING_BOOT_API';
  climbers: ClimberProviderRecord[];
  bookings: ClimberBookingRequest[];
  harvestPlans: HarvestPlanRecord[];
  transportProviders: TransportProviderRecord[];
  locations: LocationClusterRecord[];
  lastImportedDocx?: {
    fileName: string;
    importedAt: string;
    climbersAdded: number;
    climbersUpdated: number;
    plansAdded: number;
    plansUpdated: number;
  } | null;
}

/**
 * Configurable Data Provider interface.
 * MockJsonSolutionDataProvider reads `mock-data/*.json` + localStorage.
 * Future Spring Boot APIs can implement this same interface without rewriting React UI components.
 */
export interface ISolutionDataProvider {
  getDataSourceInfo(): { mode: 'MOCK_JSON_LOCAL' | 'SPRING_BOOT_API'; label: string; apiEndpoint?: string };
  loadSnapshot(): Promise<SolutionDataSnapshot>;
  upsertClimber(record: Omit<ClimberProviderRecord, 'id'> & { id?: string }): Promise<SolutionDataSnapshot>;
  deleteClimber(id: string): Promise<SolutionDataSnapshot>;
  createDemoBooking(input: Omit<ClimberBookingRequest, 'id' | 'status' | 'createdAt' | 'isDemoData'>): Promise<{
    snapshot: SolutionDataSnapshot;
    booking: ClimberBookingRequest;
  }>;
  createHarvestPlan(input: Omit<HarvestPlanRecord, 'id' | 'createdAt' | 'updatedAt'>): Promise<SolutionDataSnapshot>;
  updateHarvestPlan(id: string, patch: Partial<HarvestPlanRecord>): Promise<SolutionDataSnapshot>;
  deleteHarvestPlan(id: string): Promise<SolutionDataSnapshot>;
  resetToSeedMockData(): Promise<SolutionDataSnapshot>;
  saveSnapshot(snapshot: SolutionDataSnapshot): Promise<SolutionDataSnapshot>;
}

const STORAGE_KEY = 'coconut_solutions_data_v1';

function buildInitialSnapshot(): SolutionDataSnapshot {
  return {
    version: 1,
    dataSourceMode: 'MOCK_JSON_LOCAL',
    climbers: (climbersSeed as ClimberProviderRecord[]).map((c) => ({ ...c })),
    bookings: [],
    harvestPlans: (harvestPlansSeed as HarvestPlanRecord[]).map((h) => ({ ...h })),
    transportProviders: (transportSeed as TransportProviderRecord[]).map((t) => ({ ...t })),
    locations: (locationsSeed as LocationClusterRecord[]).map((l) => ({ ...l })),
    lastImportedDocx: null,
  };
}

export class MockJsonSolutionDataProvider implements ISolutionDataProvider {
  private apiEndpoint: string | undefined;

  constructor(config?: { apiEndpoint?: string }) {
    this.apiEndpoint = config?.apiEndpoint;
  }

  getDataSourceInfo() {
    return {
      mode: 'MOCK_JSON_LOCAL' as const,
      label: 'Mock JSON Data Layer (mock-data/*.json + browser localStorage)',
      apiEndpoint: this.apiEndpoint,
    };
  }

  private readStorage(): SolutionDataSnapshot {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const seed = buildInitialSnapshot();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw) as SolutionDataSnapshot;
      if (!parsed || !Array.isArray(parsed.climbers) || !Array.isArray(parsed.harvestPlans)) {
        const seed = buildInitialSnapshot();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      return parsed;
    } catch {
      return buildInitialSnapshot();
    }
  }

  private writeStorage(snapshot: SolutionDataSnapshot): SolutionDataSnapshot {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage quota error
    }
    return snapshot;
  }

  async loadSnapshot(): Promise<SolutionDataSnapshot> {
    return this.readStorage();
  }

  async saveSnapshot(snapshot: SolutionDataSnapshot): Promise<SolutionDataSnapshot> {
    return this.writeStorage(snapshot);
  }

  async upsertClimber(
    record: Omit<ClimberProviderRecord, 'id'> & { id?: string }
  ): Promise<SolutionDataSnapshot> {
    const snap = this.readStorage();
    const exists = record.id && snap.climbers.some((c) => c.id === record.id);
    const fullRecord: ClimberProviderRecord = {
      ...record,
      id: record.id || `clm-prov-${Date.now()}`,
    };
    const next: SolutionDataSnapshot = {
      ...snap,
      climbers: exists
        ? snap.climbers.map((c) => (c.id === fullRecord.id ? fullRecord : c))
        : [fullRecord, ...snap.climbers],
    };
    return this.writeStorage(next);
  }

  async deleteClimber(id: string): Promise<SolutionDataSnapshot> {
    const snap = this.readStorage();
    const next: SolutionDataSnapshot = {
      ...snap,
      climbers: snap.climbers.filter((c) => c.id !== id),
    };
    return this.writeStorage(next);
  }

  async createDemoBooking(
    input: Omit<ClimberBookingRequest, 'id' | 'status' | 'createdAt' | 'isDemoData'>
  ): Promise<{ snapshot: SolutionDataSnapshot; booking: ClimberBookingRequest }> {
    const snap = this.readStorage();
    const booking: ClimberBookingRequest = {
      ...input,
      id: `bkg-demo-${Date.now()}`,
      status: 'Demo Booking Confirmed',
      createdAt: new Date().toISOString().slice(0, 10),
      isDemoData: true,
    };
    const next: SolutionDataSnapshot = {
      ...snap,
      bookings: [booking, ...snap.bookings],
    };
    return { snapshot: this.writeStorage(next), booking };
  }

  async createHarvestPlan(
    input: Omit<HarvestPlanRecord, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<SolutionDataSnapshot> {
    const snap = this.readStorage();
    const today = new Date().toISOString().slice(0, 10);
    const rec: HarvestPlanRecord = {
      ...input,
      id: `hp-${Date.now()}`,
      createdAt: today,
      updatedAt: today,
    };
    const next: SolutionDataSnapshot = {
      ...snap,
      harvestPlans: [rec, ...snap.harvestPlans],
    };
    return this.writeStorage(next);
  }

  async updateHarvestPlan(
    id: string,
    patch: Partial<HarvestPlanRecord>
  ): Promise<SolutionDataSnapshot> {
    const snap = this.readStorage();
    const today = new Date().toISOString().slice(0, 10);
    const next: SolutionDataSnapshot = {
      ...snap,
      harvestPlans: snap.harvestPlans.map((h) =>
        h.id === id ? { ...h, ...patch, updatedAt: today } : h
      ),
    };
    return this.writeStorage(next);
  }

  async deleteHarvestPlan(id: string): Promise<SolutionDataSnapshot> {
    const snap = this.readStorage();
    const next: SolutionDataSnapshot = {
      ...snap,
      harvestPlans: snap.harvestPlans.filter((h) => h.id !== id),
    };
    return this.writeStorage(next);
  }

  async resetToSeedMockData(): Promise<SolutionDataSnapshot> {
    const fresh = buildInitialSnapshot();
    return this.writeStorage(fresh);
  }
}

export const solutionDataService: ISolutionDataProvider = new MockJsonSolutionDataProvider();
