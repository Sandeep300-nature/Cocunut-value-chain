import { NavSectionId, PlatformDataset } from '../types/domain';
import { createDemoDataset } from '../data/demoData';

const STORAGE_KEY = 'coconut_vc_platform_asip_b18_v1';

const VALID_SECTIONS = new Set<NavSectionId>([
  'overview',
  'value-chain',
  'node-explorer',
  'stakeholders',
  'evidence-library',
  'research-workspace',
  'reports',
  'solution-disease',
  'solution-harvest',
  'solution-climber',
  'settings',
]);

function normalizeDataset(rawParsed: PlatformDataset): PlatformDataset {
  const defaults = createDemoDataset();
  return {
    ...defaults,
    ...rawParsed,
    nodes: Array.isArray(rawParsed.nodes) ? rawParsed.nodes : defaults.nodes,
    problems: Array.isArray(rawParsed.problems) ? rawParsed.problems : defaults.problems,
    stakeholders: Array.isArray(rawParsed.stakeholders) ? rawParsed.stakeholders : defaults.stakeholders,
    documents: Array.isArray(rawParsed.documents) ? rawParsed.documents : defaults.documents,
    claims: Array.isArray(rawParsed.claims) ? rawParsed.claims : defaults.claims,
    interventions: Array.isArray(rawParsed.interventions) ? rawParsed.interventions : [],
    reportSections: Array.isArray(rawParsed.reportSections)
      ? rawParsed.reportSections
      : defaults.reportSections,
    validations: Array.isArray(rawParsed.validations) ? rawParsed.validations : [],
    researchQueries: Array.isArray(rawParsed.researchQueries) ? rawParsed.researchQueries : [],
    notifications: (Array.isArray(rawParsed.notifications)
      ? rawParsed.notifications
      : defaults.notifications
    ).map((n) => ({
      ...n,
      targetSection: VALID_SECTIONS.has(n.targetSection) ? n.targetSection : 'overview',
    })),
    settings: {
      ...defaults.settings,
      ...(rawParsed.settings || {}),
      activeCrop: rawParsed.settings?.activeCrop || defaults.settings.activeCrop || 'Coconut',
    },
  };
}

export const storageService = {
  loadDataset(): PlatformDataset {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const initial = createDemoDataset();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
        return initial;
      }
      const parsed = JSON.parse(raw) as PlatformDataset;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.nodes)) {
        const fallback = createDemoDataset();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fallback));
        return fallback;
      }
      return normalizeDataset(parsed);
    } catch {
      return createDemoDataset();
    }
  },

  saveDataset(dataset: PlatformDataset): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(dataset));
    } catch {
      // Ignore quota errors in prototype mode
    }
  },

  resetToDemo(): PlatformDataset {
    const fresh = createDemoDataset();
    this.saveDataset(fresh);
    return fresh;
  },

  clearAll(): void {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage error
    }
  },

  exportJson(dataset: PlatformDataset): string {
    return JSON.stringify(dataset, null, 2);
  },
};
