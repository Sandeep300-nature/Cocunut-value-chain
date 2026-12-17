export type NavSectionId =
  | 'overview'
  | 'value-chain'
  | 'node-explorer'
  | 'stakeholders'
  | 'evidence-library'
  | 'research-workspace'
  | 'reports'
  | 'solution-disease'
  | 'solution-harvest'
  | 'solution-climber'
  | 'settings';

export type NodeResearchStatus =
  | 'Not Started'
  | 'Initial Mapping (Unverified)'
  | 'In Research'
  | 'Pending Verification'
  | 'Verified';

export interface ValueChainNode {
  id: string;
  order: number;
  name: string;
  code: string;
  overview: string;
  activities: string[];
  inputs: string[];
  outputs: string[];
  existingPractices: string[];
  existingTechnologies: string[];
  challenges: string[];
  energyRequirements: string;
  researchStatus: NodeResearchStatus;
  completionPercent: number;
  isInitialDraft: boolean;
  isDemoData: boolean;
  updatedAt: string;
}

export type ProblemSeverity = 'Critical' | 'High' | 'Medium' | 'Low';

export type ProblemEvidenceStatus =
  | 'No Evidence'
  | 'Partial Evidence'
  | 'Pending Verification'
  | 'Verified';

export type ProblemValidationStatus =
  | 'Proposed Concept (Unverified)'
  | 'Needs Field Validation'
  | 'Field Validated'
  | 'Rejected';

export interface ProblemRecord {
  id: string;
  title: string;
  nodeIds: string[]; // Primary and optional secondary value-chain nodes
  affectedStakeholderCategory: StakeholderCategory;
  description: string;
  severity: ProblemSeverity;
  existingSolution: string;
  evidenceStatus: ProblemEvidenceStatus;
  validationStatus: ProblemValidationStatus;
  isInitialConcept: boolean;
  isDemoData: boolean;
  createdAt: string;
  updatedAt: string;
}

export type StakeholderCategory =
  | 'Coconut farmers'
  | 'Harvest workers'
  | 'Farm owners'
  | 'Agricultural experts'
  | 'Processors'
  | 'Traders'
  | 'Transporters'
  | 'Retailers'
  | 'Technology providers'
  | 'Government institutions'
  | 'Financial institutions';

export type StakeholderValidationStatus =
  | 'Unverified Demo Profile'
  | 'Contacted'
  | 'Interview Scheduled'
  | 'Field Validated';

export interface StakeholderRecord {
  id: string;
  name: string;
  category: StakeholderCategory;
  nodeIds: string[];
  location: string;
  role: string;
  challenges: string;
  contactInfo: string;
  interviewNotes: string;
  validationStatus: StakeholderValidationStatus;
  isDemoData: boolean;
  updatedAt: string;
}

export type DocumentProcessingStatus =
  | 'Uploaded (Manual Review Required)'
  | 'Queued for Future Engine'
  | 'Verified Source'
  | 'Archived';

export type DocumentCategory =
  | 'Agronomy & Cultivation'
  | 'Harvesting & Labour'
  | 'Post-Harvest & Processing'
  | 'Energy & Clean Tech'
  | 'Market & Value Chain Study'
  | 'Policy & Institutional Report'
  | 'Field Observation / Transcript';

export interface EvidenceDocument {
  id: string;
  title: string;
  fileName: string;
  fileSizeLabel: string;
  publisher: string;
  publicationDate: string;
  sourceUrl: string;
  category: DocumentCategory;
  nodeIds: string[];
  uploadDate: string;
  processingStatus: DocumentProcessingStatus;
  abstractOrSummary: string;
  isSimulatedUpload: boolean;
  isDemoData: boolean;
}

export type EvidenceVerificationStatus =
  | 'Pending Verification'
  | 'Verified'
  | 'Rejected'
  | 'Insufficient Evidence';

export interface EvidenceClaim {
  id: string;
  claim: string;
  documentId: string;
  sourceDocumentTitle: string;
  publisher: string;
  pageNumber: string;
  sourceUrl: string;
  nodeIds: string[];
  verificationStatus: EvidenceVerificationStatus;
  researchNotes: string;
  isDemoData: boolean;
  updatedAt: string;
}

export type InterventionClassification = 'Adapt' | 'Improve' | 'Innovate';

export type InterventionDevStatus =
  | 'Concept'
  | 'Design & Scoping'
  | 'Prototype'
  | 'Field Pilot'
  | 'Ready for Scale';

export type InterventionValidationStatus =
  | 'Not Validated'
  | 'Stakeholder Reviewed'
  | 'Field Tested'
  | 'Validated';

export interface InterventionRecord {
  id: string;
  name: string;
  problemIds: string[]; // Supports linking one problem to multiple interventions and vice-versa
  nodeIds: string[];
  targetUsers: string;
  proposedFunctionality: string;
  existingAlternatives: string;
  classification: InterventionClassification;
  developmentStatus: InterventionDevStatus;
  evidenceIds: string[];
  validationStatus: InterventionValidationStatus;
  isInitialConcept: boolean;
  isDemoData: boolean;
  updatedAt: string;
}

export type ASIPSectionKey =
  | 'lifecycle'
  | 'nodal-points'
  | 'stakeholders'
  | 'challenges'
  | 'package-of-practices'
  | 'technology-interventions'
  | 'capacity-building'
  | 'enterprise-opportunities'
  | 'selco-opportunity'
  | 'income-impact';

export type ReportSectionStatus = 'Draft' | 'Reviewed';

export interface ReportSection {
  id: string;
  order: number;
  key: ASIPSectionKey;
  title: string;
  promptGuide: string;
  content: string;
  status: ReportSectionStatus;
  linkedNodeIds: string[];
  linkedEvidenceIds: string[];
  missingInfoItems: string[];
  hasUnverifiedWarning: boolean;
  updatedAt: string;
}

export interface ValidationBenchmarkRecord {
  interventionId: string;
  dossierTitle?: string;
  linkedNodeId?: string;
  problemValidation: string;
  endUserFeedback: string;
  technicalSpecifications: string;
  costAndInvestment: string;
  businessModel: string;
  expectedIncomeImpact: string;
  maintenanceRequirements: string;
  capacityBuildingRequirements: string;
  pilotImplementationPlan: string;
  validationResults: string;
  updatedAt: string;
}

export type ResearchQueryCategory =
  | 'Crop Lifecycle'
  | 'Cultivation Practices'
  | 'Diseases and Pests'
  | 'Harvesting Methods'
  | 'Post-Harvest Handling'
  | 'Processing'
  | 'Storage'
  | 'Transportation'
  | 'Marketing'
  | 'Stakeholder Challenges'
  | 'Energy Requirements'
  | 'Enterprise Opportunities';

export interface ResearchQueryRecord {
  id: string;
  question: string;
  cropName?: string;
  category: ResearchQueryCategory | string;
  nodeId: string;
  submittedAt: string;
  engineStatus: 'Integration Pending';
  statusMessage: string;
  targetDocumentIds: string[];
}

export interface AppNotification {
  id: string;
  title: string;
  description: string;
  targetSection: NavSectionId;
  targetId?: string;
  timestamp: string;
  read: boolean;
  kind: 'verification' | 'warning' | 'update';
}

export interface AppSettings {
  projectCode: string;
  projectTitle: string;
  partnerOrganization: string;
  activeCrop?: string;
  researchFocus: string;
  researchEngineEndpoint: string;
  showDemoBadges: boolean;
  compactTables: boolean;
  researcherName: string;
  researcherRole: string;
}

export interface PlatformDataset {
  version: number;
  nodes: ValueChainNode[];
  problems: ProblemRecord[];
  stakeholders: StakeholderRecord[];
  documents: EvidenceDocument[];
  claims: EvidenceClaim[];
  /** Retained optional for legacy localStorage compatibility and future Solutions & Opportunities module. */
  interventions?: InterventionRecord[];
  reportSections: ReportSection[];
  validations: ValidationBenchmarkRecord[];
  researchQueries: ResearchQueryRecord[];
  notifications: AppNotification[];
  settings: AppSettings;
}
