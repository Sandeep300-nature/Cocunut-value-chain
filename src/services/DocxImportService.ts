import * as mammoth from 'mammoth/mammoth.browser';
import {
  ClimberAvailability,
  ClimberProviderRecord,
  HarvestPlanRecord,
  HarvestPlanStatus,
  SolutionDataSnapshot,
} from './SolutionDataService';

export type ImportActionType = 'ADD' | 'UPDATE';

export interface ProposedClimberImport {
  tempId: string;
  action: ImportActionType;
  existingMatchId?: string;
  selected: boolean;
  record: Partial<ClimberProviderRecord> & { name: string; location: string };
  missingFields: string[];
  warnings: string[];
  rawSnippet: string;
}

export interface ProposedHarvestPlanImport {
  tempId: string;
  action: ImportActionType;
  existingMatchId?: string;
  selected: boolean;
  record: Partial<HarvestPlanRecord> & { farmLocation: string };
  missingFields: string[];
  warnings: string[];
  rawSnippet: string;
}

export interface DocxExtractionPreview {
  fileName: string;
  extractedAt: string;
  rawTextPreview: string;
  proposedClimbers: ProposedClimberImport[];
  proposedHarvestPlans: ProposedHarvestPlanImport[];
  globalWarnings: string[];
}

const VALID_AVAIL: ClimberAvailability[] = ['Available', 'Limited', 'Booked', 'On Leave'];
const VALID_HARVEST_STATUSES: HarvestPlanStatus[] = [
  'Planned',
  'Climber Assigned',
  'Scheduled',
  'Completed',
  'Cancelled',
];

function normalizeAvailability(raw?: string): { value: ClimberAvailability; ambiguous: boolean } {
  const txt = (raw || '').trim().toLowerCase();
  if (!txt) return { value: 'Limited', ambiguous: true };
  if (txt.includes('avail') && !txt.includes('unavail')) return { value: 'Available', ambiguous: false };
  if (txt.includes('limit') || txt.includes('partial')) return { value: 'Limited', ambiguous: false };
  if (txt.includes('book') || txt.includes('busy') || txt.includes('unavail')) return { value: 'Booked', ambiguous: false };
  if (txt.includes('leave') || txt.includes('off')) return { value: 'On Leave', ambiguous: false };
  const exact = VALID_AVAIL.find((v) => v.toLowerCase() === txt);
  return exact ? { value: exact, ambiguous: false } : { value: 'Limited', ambiguous: true };
}

function normalizeHarvestStatus(raw?: string): { value: HarvestPlanStatus; ambiguous: boolean } {
  const txt = (raw || '').trim().toLowerCase();
  if (!txt) return { value: 'Planned', ambiguous: true };
  const exact = VALID_HARVEST_STATUSES.find((s) => s.toLowerCase() === txt);
  if (exact) return { value: exact, ambiguous: false };
  if (txt.includes('cancel')) return { value: 'Cancelled', ambiguous: false };
  if (txt.includes('complet') || txt.includes('done')) return { value: 'Completed', ambiguous: false };
  if (txt.includes('assign')) return { value: 'Climber Assigned', ambiguous: false };
  if (txt.includes('sched')) return { value: 'Scheduled', ambiguous: false };
  if (txt.includes('plan')) return { value: 'Planned', ambiguous: false };
  return { value: 'Planned', ambiguous: true };
}

function parsePositiveInt(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, '').match(/\d+/);
  if (!cleaned) return null;
  const num = parseInt(cleaned[0], 10);
  return Number.isFinite(num) && num > 0 ? num : null;
}

function parseIsoDateOrNull(raw?: string): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
  const d = new Date(trimmed);
  if (!Number.isNaN(d.getTime())) {
    return d.toISOString().slice(0, 10);
  }
  return null;
}

function normalizeKey(rawKey: string): string {
  return rawKey.toLowerCase().replace(/[^a-z0-9]/g, '');
}

const PRIMARY_KEYS = new Set(['name', 'workername', 'climbername', 'providername', 'serviceprovider', 'farmlocation']);
const PLAN_ONLY_KEYS = new Set(['farmlocation', 'palmcount', 'numberofpalms', 'expectedharvestdate', 'harvestdate', 'estimatedquantity', 'harveststatus']);

function parseKvBlocks(rawText: string): Array<Record<string, string>> {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim());
  const blocks: Array<Record<string, string>> = [];
  let current: Record<string, string> = {};
  let blankStreak = 0;

  const pushCurrent = () => {
    if (Object.keys(current).length > 0) {
      blocks.push(current);
      current = {};
    }
  };

  for (const line of lines) {
    // Note: mammoth.extractRawText inserts 1 blank line between consecutive <w:p> paragraphs,
    // so only 2+ consecutive blank lines represent an explicit blank separator paragraph.
    if (!line) {
      blankStreak += 1;
      if (blankStreak >= 2) {
        pushCurrent();
      }
      continue;
    }
    blankStreak = 0;

    if (/^[-=_*]{3,}$/.test(line)) {
      pushCurrent();
      continue;
    }

    // Section headings like "[Climber]" or "Record 1" or "Harvest Plan" split blocks
    if (/^\[?(record|entry|climber|harvest\s*plan)\s*#?\d*\]?\s*$/i.test(line)) {
      pushCurrent();
      continue;
    }

    const kvMatch = line.match(/^([^:]{2,40}):\s*(.+)$/);
    if (kvMatch) {
      const k = normalizeKey(kvMatch[1]);
      const v = kvMatch[2].trim();
      const hasClimberIdentity = Boolean(
        current.name || current.workername || current.climbername || current.providername || current.serviceprovider
      );
      const hasPlanIdentity = Boolean(current.farmlocation || current.palmcount || current.numberofpalms);

      if (
        current[k] !== undefined ||
        (PRIMARY_KEYS.has(k) && Object.keys(current).length > 0) ||
        (hasClimberIdentity && PLAN_ONLY_KEYS.has(k)) ||
        (hasPlanIdentity && (k === 'name' || k === 'workername' || k === 'providername'))
      ) {
        pushCurrent();
      }
      current[k] = v;
    }
  }
  pushCurrent();
  return blocks;
}

function parseHtmlTables(html: string): Array<Record<string, string>> {
  if (typeof DOMParser === 'undefined') return [];
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const tables = Array.from(doc.querySelectorAll('table'));
  const rowsAsRecords: Array<Record<string, string>> = [];

  for (const table of tables) {
    const trs = Array.from(table.querySelectorAll('tr'));
    if (trs.length < 2) continue;
    const headers = Array.from(trs[0].querySelectorAll('th,td')).map((c) =>
      normalizeKey(c.textContent || '')
    );
    for (let i = 1; i < trs.length; i++) {
      const cells = Array.from(trs[i].querySelectorAll('td,th')).map((c) =>
        (c.textContent || '').trim()
      );
      const rec: Record<string, string> = {};
      headers.forEach((h, idx) => {
        if (h && cells[idx]) rec[h] = cells[idx];
      });
      if (Object.keys(rec).length > 0) rowsAsRecords.push(rec);
    }
  }
  return rowsAsRecords;
}

function buildClimberProposal(
  fields: Record<string, string>,
  idx: number,
  existingClimbers: ClimberProviderRecord[]
): ProposedClimberImport | null {
  const name =
    fields.name ||
    fields.workername ||
    fields.climbername ||
    fields.serviceprovider ||
    fields.providername ||
    '';
  const location = fields.location || fields.cluster || fields.village || '';
  const isClimberLike = Boolean(
    name ||
      fields.servicetype ||
      fields.experience ||
      fields.approximatecharge ||
      fields.charge ||
      fields.availability
  );
  if (!isClimberLike || fields.farmlocation || fields.palmcount || fields.numberofpalms) {
    return null;
  }

  const missingFields: string[] = [];
  const warnings: string[] = [];

  if (!name) missingFields.push('Worker/Provider Name');
  if (!location) missingFields.push('Location');

  const contactRaw = fields.contact || fields.contactnumber || fields.phone || '';
  if (!contactRaw) {
    missingFields.push('Contact Number (not invented — flagged as missing)');
  }

  const availParsed = normalizeAvailability(fields.availability || fields.availabilitystatus);
  if (availParsed.ambiguous) {
    warnings.push(
      `Availability "${fields.availability || 'missing'}" was missing or ambiguous; flagged for review (defaulted to "${availParsed.value}").`
    );
  }

  const chargeRaw = fields.approximatecharge || fields.charge || fields.rate || '';
  if (!chargeRaw) {
    warnings.push('Approximate service charge missing in document.');
  }

  const serviceType = fields.servicetype || fields.service || '';
  if (!serviceType) {
    missingFields.push('Service Type');
  }

  const experience = fields.experience || '';
  if (!experience) {
    warnings.push('Experience not specified in document.');
  }

  const match = name
    ? existingClimbers.find((c) => c.name.toLowerCase() === name.toLowerCase())
    : undefined;

  return {
    tempId: `docx-clm-${idx}-${Date.now()}`,
    action: match ? 'UPDATE' : 'ADD',
    existingMatchId: match?.id,
    selected: missingFields.length === 0,
    record: {
      id: match?.id,
      name: name || '(Missing Name — Review Required)',
      location: location || '(Missing Location)',
      contactNumber: contactRaw || 'Not provided in DOCX (flagged)',
      availability: availParsed.value,
      availabilitySchedule: fields.schedule || fields.availabilityschedule || 'From DOCX import (unspecified hours)',
      serviceType: serviceType || 'Unspecified in DOCX',
      experience: experience || 'Not specified in DOCX',
      approximateCharge: chargeRaw || 'Not specified in DOCX (illustrative only)',
      dailyCapacityPalms: parsePositiveInt(fields.dailycapacity || fields.capacity),
      notes: fields.notes || 'Imported from Word (.docx) document (demonstration/imported record).',
      isDemoData: true,
    },
    missingFields,
    warnings,
    rawSnippet: Object.entries(fields)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | '),
  };
}

function buildHarvestPlanProposal(
  fields: Record<string, string>,
  idx: number,
  existingPlans: HarvestPlanRecord[]
): ProposedHarvestPlanImport | null {
  const farmLocation = fields.farmlocation || fields.farm || fields.plot || fields.location || '';
  const isPlanLike = Boolean(
    fields.farmlocation ||
      fields.palmcount ||
      fields.numberofpalms ||
      fields.palms ||
      fields.expectedharvestdate ||
      fields.harvestdate ||
      fields.estimatedquantity ||
      fields.quantity
  );
  if (!isPlanLike) return null;

  const missingFields: string[] = [];
  const warnings: string[] = [];

  if (!farmLocation) missingFields.push('Farm Location');

  const palmCount = parsePositiveInt(
    fields.palmcount || fields.numberofpalms || fields.palms
  );
  if (palmCount === null) {
    missingFields.push('Number of Palms (missing or non-numeric)');
  }

  const harvestDateRaw = fields.expectedharvestdate || fields.harvestdate || fields.date || '';
  const parsedDate = parseIsoDateOrNull(harvestDateRaw);
  if (!parsedDate) {
    missingFields.push('Expected Harvest Date (YYYY-MM-DD missing or invalid)');
  }

  const estQty = parsePositiveInt(
    fields.estimatedquantity || fields.quantity || fields.coconuts
  );
  if (estQty === null) {
    warnings.push('Estimated coconut quantity missing or non-numeric in document.');
  }

  const statusParsed = normalizeHarvestStatus(fields.harveststatus || fields.status);
  if (statusParsed.ambiguous && (fields.harveststatus || fields.status)) {
    warnings.push(`Harvest status "${fields.harveststatus || fields.status}" could not be mapped unambiguously.`);
  }

  const match =
    farmLocation && parsedDate
      ? existingPlans.find(
          (p) =>
            p.farmLocation.toLowerCase() === farmLocation.toLowerCase() &&
            p.expectedHarvestDate === parsedDate
        )
      : undefined;

  return {
    tempId: `docx-hp-${idx}-${Date.now()}`,
    action: match ? 'UPDATE' : 'ADD',
    existingMatchId: match?.id,
    selected: missingFields.length === 0,
    record: {
      id: match?.id,
      farmLocation: farmLocation || '(Missing Farm Location)',
      palmCount: palmCount ?? 0,
      expectedHarvestDate: parsedDate || '',
      estimatedQuantity: estQty ?? 0,
      assignedClimberId: '',
      assignedClimberName: fields.climber || fields.assignedclimber || 'Unassigned (from DOCX)',
      estimatedHarvestingCapacity:
        fields.capacity || fields.estimatedharvestingcapacity || 'Pending climber assignment',
      collectionArrangement:
        fields.collection || fields.collectionarrangement || 'Not specified in DOCX',
      transportProviderId: '',
      transportAvailability:
        fields.transport || fields.transportavailability || 'Not specified in DOCX',
      harvestStatus: statusParsed.value,
      notes: fields.notes || 'Imported from Word (.docx) document.',
      isDemoData: true,
    },
    missingFields,
    warnings,
    rawSnippet: Object.entries(fields)
      .map(([k, v]) => `${k}: ${v}`)
      .join(' | '),
  };
}

export async function parseDocxForSolutionImport(
  file: File,
  currentSnapshot: SolutionDataSnapshot
): Promise<DocxExtractionPreview> {
  if (!/\.docx$/i.test(file.name)) {
    throw new Error(`Unsupported file "${file.name}". Please upload a Word document (.docx).`);
  }

  const arrayBuffer = await file.arrayBuffer();
  const [textResult, htmlResult] = await Promise.all([
    mammoth.extractRawText({ arrayBuffer }),
    mammoth.convertToHtml({ arrayBuffer }),
  ]);

  const rawText = textResult.value || '';
  const html = htmlResult.value || '';

  const tableRecords = parseHtmlTables(html);
  const kvBlocks = parseKvBlocks(rawText);
  const allCandidateBlocks = [...tableRecords, ...kvBlocks];

  const proposedClimbers: ProposedClimberImport[] = [];
  const proposedHarvestPlans: ProposedHarvestPlanImport[] = [];
  const globalWarnings: string[] = [];

  if (!rawText.trim()) {
    globalWarnings.push('The uploaded Word document appears to contain no extractable text.');
  }

  allCandidateBlocks.forEach((block, idx) => {
    const planCandidate = buildHarvestPlanProposal(block, idx, currentSnapshot.harvestPlans);
    if (planCandidate) {
      proposedHarvestPlans.push(planCandidate);
      return;
    }
    const climberCandidate = buildClimberProposal(block, idx, currentSnapshot.climbers);
    if (climberCandidate) {
      proposedClimbers.push(climberCandidate);
    }
  });

  if (proposedClimbers.length === 0 && proposedHarvestPlans.length === 0) {
    globalWarnings.push(
      'No structured Climber or Harvest Plan records were recognized. Use "Field: Value" lines or a headered table in the .docx file.'
    );
  }

  return {
    fileName: file.name,
    extractedAt: new Date().toISOString(),
    rawTextPreview: rawText.slice(0, 1500),
    proposedClimbers,
    proposedHarvestPlans,
    globalWarnings,
  };
}

export function applyConfirmedDocxImport(
  snapshot: SolutionDataSnapshot,
  preview: DocxExtractionPreview
): {
  nextSnapshot: SolutionDataSnapshot;
  summary: { climbersAdded: number; climbersUpdated: number; plansAdded: number; plansUpdated: number };
} {
  let climbers = [...snapshot.climbers];
  let harvestPlans = [...snapshot.harvestPlans];
  let climbersAdded = 0;
  let climbersUpdated = 0;
  let plansAdded = 0;
  let plansUpdated = 0;

  for (const item of preview.proposedClimbers) {
    if (!item.selected) continue;
    if (item.action === 'UPDATE' && item.existingMatchId) {
      climbers = climbers.map((c) =>
        c.id === item.existingMatchId ? { ...c, ...item.record, id: c.id } : c
      );
      climbersUpdated++;
    } else {
      const newRec: ClimberProviderRecord = {
        id: `clm-docx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: item.record.name,
        location: item.record.location,
        contactNumber: item.record.contactNumber || 'Not provided in DOCX',
        availability: item.record.availability || 'Limited',
        availabilitySchedule: item.record.availabilitySchedule || 'Imported via DOCX',
        serviceType: item.record.serviceType || 'Unspecified',
        experience: item.record.experience || 'Not specified',
        approximateCharge: item.record.approximateCharge || 'Not specified (illustrative only)',
        dailyCapacityPalms: item.record.dailyCapacityPalms ?? null,
        notes: item.record.notes || '',
        isDemoData: true,
      };
      climbers = [newRec, ...climbers];
      climbersAdded++;
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  for (const item of preview.proposedHarvestPlans) {
    if (!item.selected) continue;
    if (item.action === 'UPDATE' && item.existingMatchId) {
      harvestPlans = harvestPlans.map((h) =>
        h.id === item.existingMatchId
          ? { ...h, ...item.record, id: h.id, updatedAt: today }
          : h
      );
      plansUpdated++;
    } else {
      const newPlan: HarvestPlanRecord = {
        id: `hp-docx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        farmLocation: item.record.farmLocation,
        palmCount: item.record.palmCount ?? 0,
        expectedHarvestDate: item.record.expectedHarvestDate || '',
        estimatedQuantity: item.record.estimatedQuantity ?? 0,
        assignedClimberId: item.record.assignedClimberId || '',
        assignedClimberName: item.record.assignedClimberName || 'Unassigned',
        estimatedHarvestingCapacity:
          item.record.estimatedHarvestingCapacity || 'Pending climber assignment',
        collectionArrangement: item.record.collectionArrangement || 'Not specified',
        transportProviderId: item.record.transportProviderId || '',
        transportAvailability: item.record.transportAvailability || 'Not specified',
        harvestStatus: item.record.harvestStatus || 'Planned',
        notes: item.record.notes || '',
        createdAt: today,
        updatedAt: today,
        isDemoData: true,
      };
      harvestPlans = [newPlan, ...harvestPlans];
      plansAdded++;
    }
  }

  const nextSnapshot: SolutionDataSnapshot = {
    ...snapshot,
    climbers,
    harvestPlans,
    lastImportedDocx: {
      fileName: preview.fileName,
      importedAt: new Date().toISOString(),
      climbersAdded,
      climbersUpdated,
      plansAdded,
      plansUpdated,
    },
  };

  return {
    nextSnapshot,
    summary: { climbersAdded, climbersUpdated, plansAdded, plansUpdated },
  };
}
