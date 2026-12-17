import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  PlatformDataset,
  NavSectionId,
  ValueChainNode,
  StakeholderRecord,
  EvidenceDocument,
  EvidenceClaim,
  ReportSection,
  ValidationBenchmarkRecord,
  ResearchQueryRecord,
  AppSettings,
} from '../types/domain';
import { storageService } from '../services/storageService';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

interface PlatformContextValue {
  dataset: PlatformDataset;
  activeNav: NavSectionId;
  selectedNodeId: string;
  selectedReportSectionId: string;
  toasts: ToastMessage[];

  navigateTo: (section: NavSectionId, options?: { nodeId?: string; reportSectionId?: string }) => void;
  setSelectedNodeId: (id: string) => void;
  setSelectedReportSectionId: (id: string) => void;

  notify: (title: string, description?: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;

  // Value chain node CRUD
  addNode: (node: Omit<ValueChainNode, 'id' | 'updatedAt'>) => ValueChainNode;
  updateNode: (id: string, patch: Partial<ValueChainNode>) => void;
  deleteNode: (id: string) => void;
  reorderNode: (id: string, direction: 'left' | 'right') => void;

  // Stakeholder CRUD
  addStakeholder: (stakeholder: Omit<StakeholderRecord, 'id' | 'updatedAt'>) => StakeholderRecord;
  updateStakeholder: (id: string, patch: Partial<StakeholderRecord>) => void;
  deleteStakeholder: (id: string) => void;

  // Evidence Documents & Claims CRUD
  addDocument: (doc: Omit<EvidenceDocument, 'id' | 'uploadDate'>) => EvidenceDocument;
  updateDocument: (id: string, patch: Partial<EvidenceDocument>) => void;
  deleteDocument: (id: string) => void;
  addClaim: (claim: Omit<EvidenceClaim, 'id' | 'updatedAt'>) => EvidenceClaim;
  updateClaim: (id: string, patch: Partial<EvidenceClaim>) => void;
  deleteClaim: (id: string) => void;

  // Report Sections
  updateReportSection: (id: string, patch: Partial<ReportSection>) => void;

  // Validation & Benchmarking
  upsertValidation: (record: ValidationBenchmarkRecord) => void;
  deleteValidation: (interventionId: string) => void;

  // Research Workspace Queries
  addResearchQuery: (query: ResearchQueryRecord) => void;

  // Notifications & Settings
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetDemoDataset: () => void;
  importDatasetJson: (jsonText: string) => boolean;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

const todayStr = () => new Date().toISOString().slice(0, 10);

export const PlatformProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dataset, setDataset] = useState<PlatformDataset>(() => storageService.loadDataset());
  const [activeNav, setActiveNav] = useState<NavSectionId>('overview');
  const [selectedNodeId, setSelectedNodeId] = useState<string>(() => dataset.nodes[3]?.id || dataset.nodes[0]?.id || 'node-1');
  const [selectedReportSectionId, setSelectedReportSectionId] = useState<string>(() => dataset.reportSections[0]?.id || 'rep-1');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    storageService.saveDataset(dataset);
  }, [dataset]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback((title: string, description?: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, description, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const navigateTo = useCallback(
    (
      section: NavSectionId,
      options?: { nodeId?: string; reportSectionId?: string }
    ) => {
      setActiveNav(section);
      if (options?.nodeId) setSelectedNodeId(options.nodeId);
      if (options?.reportSectionId) setSelectedReportSectionId(options.reportSectionId);
    },
    []
  );

  // Value chain node CRUD
  const addNode = useCallback(
    (nodeData: Omit<ValueChainNode, 'id' | 'updatedAt'>) => {
      const newNode: ValueChainNode = {
        ...nodeData,
        id: `node-${Date.now()}`,
        updatedAt: todayStr(),
      };
      setDataset((prev) => ({
        ...prev,
        nodes: [...prev.nodes, newNode].sort((a, b) => a.order - b.order),
      }));
      setSelectedNodeId(newNode.id);
      notify('Value-chain node added', `"${newNode.name}" saved to local workspace.`, 'success');
      return newNode;
    },
    [notify]
  );

  const updateNode = useCallback(
    (id: string, patch: Partial<ValueChainNode>) => {
      setDataset((prev) => ({
        ...prev,
        nodes: prev.nodes
          .map((n) => (n.id === id ? { ...n, ...patch, updatedAt: todayStr() } : n))
          .sort((a, b) => a.order - b.order),
      }));
      notify('Stage record updated', 'Changes saved to LocalStorage.', 'success');
    },
    [notify]
  );

  const deleteNode = useCallback(
    (id: string) => {
      setDataset((prev) => {
        const remaining = prev.nodes
          .filter((n) => n.id !== id)
          .sort((a, b) => a.order - b.order)
          .map((n, idx) => ({ ...n, order: idx + 1 }));
        return {
          ...prev,
          nodes: remaining,
          problems: prev.problems.map((p) => ({ ...p, nodeIds: p.nodeIds.filter((nid) => nid !== id) })),
          stakeholders: prev.stakeholders.map((s) => ({ ...s, nodeIds: s.nodeIds.filter((nid) => nid !== id) })),
          documents: prev.documents.map((d) => ({ ...d, nodeIds: d.nodeIds.filter((nid) => nid !== id) })),
          claims: prev.claims.map((c) => ({ ...c, nodeIds: c.nodeIds.filter((nid) => nid !== id) })),
          interventions: (prev.interventions || []).map((i) => ({
            ...i,
            nodeIds: i.nodeIds.filter((nid) => nid !== id),
          })),
        };
      });
      notify('Value-chain node removed', 'Related links were updated.', 'warning');
    },
    [notify]
  );

  const reorderNode = useCallback((id: string, direction: 'left' | 'right') => {
    setDataset((prev) => {
      const sorted = [...prev.nodes].sort((a, b) => a.order - b.order);
      const index = sorted.findIndex((n) => n.id === id);
      if (index === -1) return prev;
      const swapIndex = direction === 'left' ? index - 1 : index + 1;
      if (swapIndex < 0 || swapIndex >= sorted.length) return prev;
      const temp = sorted[index];
      sorted[index] = sorted[swapIndex];
      sorted[swapIndex] = temp;
      const renumbered = sorted.map((n, idx) => ({ ...n, order: idx + 1 }));
      return { ...prev, nodes: renumbered };
    });
  }, []);

  // Stakeholder CRUD
  const addStakeholder = useCallback(
    (data: Omit<StakeholderRecord, 'id' | 'updatedAt'>) => {
      const rec: StakeholderRecord = {
        ...data,
        id: `stk-${Date.now()}`,
        updatedAt: todayStr(),
      };
      setDataset((prev) => ({ ...prev, stakeholders: [rec, ...prev.stakeholders] }));
      notify('Stakeholder added', `"${rec.name}" added to directory.`, 'success');
      return rec;
    },
    [notify]
  );

  const updateStakeholder = useCallback(
    (id: string, patch: Partial<StakeholderRecord>) => {
      setDataset((prev) => ({
        ...prev,
        stakeholders: prev.stakeholders.map((s) => (s.id === id ? { ...s, ...patch, updatedAt: todayStr() } : s)),
      }));
      notify('Stakeholder profile updated', undefined, 'success');
    },
    [notify]
  );

  const deleteStakeholder = useCallback(
    (id: string) => {
      setDataset((prev) => ({
        ...prev,
        stakeholders: prev.stakeholders.filter((s) => s.id !== id),
      }));
      notify('Stakeholder deleted', undefined, 'warning');
    },
    [notify]
  );

  // Document & Claim CRUD
  const addDocument = useCallback(
    (data: Omit<EvidenceDocument, 'id' | 'uploadDate'>) => {
      const rec: EvidenceDocument = {
        ...data,
        id: `doc-${Date.now()}`,
        uploadDate: todayStr(),
      };
      setDataset((prev) => ({ ...prev, documents: [rec, ...prev.documents] }));
      notify('Document catalogued locally', `"${rec.title}" added (manual verification required).`, 'success');
      return rec;
    },
    [notify]
  );

  const updateDocument = useCallback(
    (id: string, patch: Partial<EvidenceDocument>) => {
      setDataset((prev) => ({
        ...prev,
        documents: prev.documents.map((d) => (d.id === id ? { ...d, ...patch } : d)),
      }));
      notify('Document status updated', undefined, 'success');
    },
    [notify]
  );

  const deleteDocument = useCallback(
    (id: string) => {
      setDataset((prev) => ({
        ...prev,
        documents: prev.documents.filter((d) => d.id !== id),
        claims: prev.claims.filter((c) => c.documentId !== id),
      }));
      notify('Document removed from catalog', undefined, 'warning');
    },
    [notify]
  );

  const addClaim = useCallback(
    (data: Omit<EvidenceClaim, 'id' | 'updatedAt'>) => {
      const rec: EvidenceClaim = {
        ...data,
        id: `clm-${Date.now()}`,
        updatedAt: todayStr(),
      };
      setDataset((prev) => ({ ...prev, claims: [rec, ...prev.claims] }));
      notify('Evidence claim logged', 'Status set to ' + rec.verificationStatus, 'success');
      return rec;
    },
    [notify]
  );

  const updateClaim = useCallback(
    (id: string, patch: Partial<EvidenceClaim>) => {
      setDataset((prev) => ({
        ...prev,
        claims: prev.claims.map((c) => (c.id === id ? { ...c, ...patch, updatedAt: todayStr() } : c)),
      }));
      notify('Evidence verification updated', undefined, 'success');
    },
    [notify]
  );

  const deleteClaim = useCallback(
    (id: string) => {
      setDataset((prev) => ({
        ...prev,
        claims: prev.claims.filter((c) => c.id !== id),
      }));
      notify('Evidence claim deleted', undefined, 'warning');
    },
    [notify]
  );

  // Report Sections
  const updateReportSection = useCallback(
    (id: string, patch: Partial<ReportSection>) => {
      setDataset((prev) => ({
        ...prev,
        reportSections: prev.reportSections.map((s) =>
          s.id === id ? { ...s, ...patch, updatedAt: todayStr() } : s
        ),
      }));
      notify('Report section saved', undefined, 'success');
    },
    [notify]
  );

  // Validation & Benchmarking
  const upsertValidation = useCallback(
    (record: ValidationBenchmarkRecord) => {
      setDataset((prev) => {
        const exists = prev.validations.some((v) => v.interventionId === record.interventionId);
        const updated = { ...record, updatedAt: todayStr() };
        return {
          ...prev,
          validations: exists
            ? prev.validations.map((v) => (v.interventionId === record.interventionId ? updated : v))
            : [...prev.validations, updated],
        };
      });
      notify('Validation record saved', 'Field benchmarking data stored locally.', 'success');
    },
    [notify]
  );

  const deleteValidation = useCallback(
    (interventionId: string) => {
      setDataset((prev) => ({
        ...prev,
        validations: prev.validations.filter((v) => v.interventionId !== interventionId),
      }));
      notify('Validation dossier removed', undefined, 'warning');
    },
    [notify]
  );

  // Research Workspace
  const addResearchQuery = useCallback((query: ResearchQueryRecord) => {
    setDataset((prev) => ({
      ...prev,
      researchQueries: [query, ...prev.researchQueries],
    }));
  }, []);

  // Notifications & Settings
  const markNotificationRead = useCallback((id: string) => {
    setDataset((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setDataset((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const updateSettings = useCallback(
    (patch: Partial<AppSettings>) => {
      setDataset((prev) => ({
        ...prev,
        settings: { ...prev.settings, ...patch },
      }));
      notify('Settings saved', undefined, 'success');
    },
    [notify]
  );

  const resetDemoDataset = useCallback(() => {
    const fresh = storageService.resetToDemo();
    setDataset(fresh);
    setSelectedNodeId(fresh.nodes[3]?.id || fresh.nodes[0]?.id || 'node-1');
    setSelectedReportSectionId(fresh.reportSections[0]?.id || 'rep-1');
    notify('Workspace reset to demonstration dataset', 'All local edits restored to initial ASIP B18 demo state.', 'info');
  }, [notify]);

  const importDatasetJson = useCallback(
    (jsonText: string) => {
      try {
        const parsed = JSON.parse(jsonText) as PlatformDataset;
        if (!parsed || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.reportSections)) {
          notify('Invalid workspace file', 'JSON does not match the Coconut Platform schema.', 'error');
          return false;
        }
        setDataset(parsed);
        storageService.saveDataset(parsed);
        notify('Workspace imported', 'Loaded records from JSON backup.', 'success');
        return true;
      } catch {
        notify('JSON parse failed', 'Could not parse the selected file.', 'error');
        return false;
      }
    },
    [notify]
  );

  return (
    <PlatformContext.Provider
      value={{
        dataset,
        activeNav,
        selectedNodeId,
        selectedReportSectionId,
        toasts,
        navigateTo,
        setSelectedNodeId,
        setSelectedReportSectionId,
        notify,
        dismissToast,
        addNode,
        updateNode,
        deleteNode,
        reorderNode,
        addStakeholder,
        updateStakeholder,
        deleteStakeholder,
        addDocument,
        updateDocument,
        deleteDocument,
        addClaim,
        updateClaim,
        deleteClaim,
        updateReportSection,
        upsertValidation,
        deleteValidation,
        addResearchQuery,
        markNotificationRead,
        markAllNotificationsRead,
        updateSettings,
        resetDemoDataset,
        importDatasetJson,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
};

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used within PlatformProvider');
  return ctx;
}
