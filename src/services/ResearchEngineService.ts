import { EvidenceDocument, ResearchQueryCategory, ResearchQueryRecord } from '../types/domain';

export interface ResearchEngineCapabilities {
  status: 'PENDING_INTEGRATION';
  statusLabel: string;
  statusMessage: string;
  supportedTasks: string[];
  endpointConfigured: string;
}

export interface ResearchQueryRequest {
  question: string;
  cropName?: string;
  category: ResearchQueryCategory | string;
  nodeId: string;
  approvedDocumentIds: string[];
}

export interface ResearchQueryPlaceholderResult {
  queryRecord: ResearchQueryRecord;
  extractedFindings: never[];
  evidenceReferences: never[];
  missingInformationIndicators: string[];
  integrationNotice: string;
}

export interface DocumentIngestionRequest {
  document: EvidenceDocument;
  nodeId: string;
}

export interface DocumentIngestionResult {
  acceptedForLocalCatalog: boolean;
  engineExtractionPerformed: boolean;
  statusMessage: string;
}

/**
 * Decoupled service interface for future AI Research Engine integration.
 * Kept strictly separate from UI components so an external backend / RAG
 * pipeline can be plugged in later without altering frontend workflows.
 */
export interface ResearchEngineService {
  getEngineStatus(endpoint?: string): ResearchEngineCapabilities;
  ingestDocument(request: DocumentIngestionRequest): Promise<DocumentIngestionResult>;
  executeQuery(request: ResearchQueryRequest): Promise<ResearchQueryPlaceholderResult>;
}

/**
 * Frontend-only placeholder implementation.
 * Never fabricates AI answers, statistics, or extracted claims.
 */
export class PendingResearchEngineService implements ResearchEngineService {
  getEngineStatus(endpoint = ''): ResearchEngineCapabilities {
    return {
      status: 'PENDING_INTEGRATION',
      statusLabel: 'Research Engine Integration Pending',
      statusMessage:
        'The research engine will process approved sources, extract evidence-backed findings and organise them into the coconut value-chain research structure.',
      supportedTasks: [
        'PDF source parsing & page-level indexing',
        'AI crop-specific problem discovery & stakeholder mapping',
        'Claim extraction with source page provenance',
        'Duplicate & conflicting finding detection',
        'Gap & missing-evidence detection for ASIP B18',
      ],
      endpointConfigured: endpoint,
    };
  }

  async ingestDocument(request: DocumentIngestionRequest): Promise<DocumentIngestionResult> {
    return {
      acceptedForLocalCatalog: true,
      engineExtractionPerformed: false,
      statusMessage: `Document "${request.document.title}" saved to local workspace catalog for node "${request.nodeId}". Automatic extraction is disabled while Research Engine Integration is Pending.`,
    };
  }

  async executeQuery(request: ResearchQueryRequest): Promise<ResearchQueryPlaceholderResult> {
    const queryRecord: ResearchQueryRecord = {
      id: `rq-${Date.now()}`,
      question: request.question.trim(),
      cropName: request.cropName || 'Coconut',
      category: request.category,
      nodeId: request.nodeId,
      submittedAt: new Date().toISOString(),
      engineStatus: 'Integration Pending',
      statusMessage:
        'Query queued locally. No synthetic findings were generated because the external Research Engine is not yet connected.',
      targetDocumentIds: request.approvedDocumentIds,
    };

    return {
      queryRecord,
      extractedFindings: [],
      evidenceReferences: [],
      missingInformationIndicators: [
        'External Research Engine service endpoint not connected',
        `${request.approvedDocumentIds.length} source document(s) catalogued locally awaiting automated indexing`,
        'Manual verification in Evidence Library remains active',
      ],
      integrationNotice:
        'Research Engine Integration Pending: Connect an approved backend ResearchEngineService provider to run automated source extraction.',
    };
  }
}

export const researchEngineService: ResearchEngineService = new PendingResearchEngineService();
