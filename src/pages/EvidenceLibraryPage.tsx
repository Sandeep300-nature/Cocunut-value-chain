import React, { useState, useMemo, useRef } from 'react';
import {
  Upload,
  FileText,
  ExternalLink,
  Plus,
  Search,
  Eye,
  Trash2,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  DocumentCategory,
  DocumentProcessingStatus,
  EvidenceClaim,
  EvidenceDocument,
  EvidenceVerificationStatus,
} from '../types/domain';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge, DemoBadge, toneForResearchStatus } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

const DOC_CATEGORIES: DocumentCategory[] = [
  'Agronomy & Cultivation',
  'Harvesting & Labour',
  'Post-Harvest & Processing',
  'Energy & Clean Tech',
  'Market & Value Chain Study',
  'Policy & Institutional Report',
  'Field Observation / Transcript',
];

const CLAIM_STATUSES: EvidenceVerificationStatus[] = [
  'Pending Verification',
  'Verified',
  'Rejected',
  'Insufficient Evidence',
];

export const EvidenceLibraryPage: React.FC = () => {
  const {
    dataset,
    addDocument,
    updateDocument,
    deleteDocument,
    addClaim,
    updateClaim,
    deleteClaim,
    notify,
  } = usePlatform();

  const [activeTab, setActiveTab] = useState<'documents' | 'claims'>('documents');
  const [search, setSearch] = useState('');
  const [filterNode, setFilterNode] = useState('all');
  const [filterClaimStatus, setFilterClaimStatus] = useState('all');

  const [previewDoc, setPreviewDoc] = useState<EvidenceDocument | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [claimModalOpen, setClaimModalOpen] = useState(false);
  const [editingClaim, setEditingClaim] = useState<EvidenceClaim | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [docForm, setDocForm] = useState<{
    title: string;
    fileName: string;
    fileSizeLabel: string;
    publisher: string;
    publicationDate: string;
    sourceUrl: string;
    category: DocumentCategory;
    nodeIds: string[];
    abstractOrSummary: string;
  }>({
    title: '',
    fileName: '',
    fileSizeLabel: '',
    publisher: '',
    publicationDate: new Date().toISOString().slice(0, 10),
    sourceUrl: '',
    category: 'Market & Value Chain Study',
    nodeIds: [dataset.nodes[3]?.id || dataset.nodes[0]?.id || 'node-1'],
    abstractOrSummary: '',
  });

  const [claimForm, setClaimForm] = useState<{
    claim: string;
    documentId: string;
    pageNumber: string;
    sourceUrl: string;
    nodeIds: string[];
    verificationStatus: EvidenceVerificationStatus;
    researchNotes: string;
  }>({
    claim: '',
    documentId: dataset.documents[0]?.id || '',
    pageNumber: '',
    sourceUrl: '',
    nodeIds: [dataset.nodes[3]?.id || dataset.nodes[0]?.id || 'node-1'],
    verificationStatus: 'Pending Verification',
    researchNotes: '',
  });

  const handleFileChosen = (file: File | undefined) => {
    if (!file) return;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel = sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
    setDocForm((prev) => ({
      ...prev,
      fileName: file.name,
      fileSizeLabel: sizeLabel,
      title: prev.title || file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
    }));
    setUploadModalOpen(true);
  };

  const handleUploadSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.title.trim()) {
      notify('Document title required', undefined, 'warning');
      return;
    }
    addDocument({
      title: docForm.title.trim(),
      fileName: docForm.fileName || 'uploaded_document.pdf',
      fileSizeLabel: docForm.fileSizeLabel || 'Local PDF',
      publisher: docForm.publisher.trim() || 'Unspecified Publisher',
      publicationDate: docForm.publicationDate,
      sourceUrl: docForm.sourceUrl.trim(),
      category: docForm.category,
      nodeIds: docForm.nodeIds,
      processingStatus: 'Uploaded (Manual Review Required)',
      abstractOrSummary:
        docForm.abstractOrSummary.trim() ||
        'Simulated local PDF upload. Manual review required — no automatic claim extraction was performed.',
      isSimulatedUpload: true,
      isDemoData: false,
    });
    setUploadModalOpen(false);
    setDocForm({
      title: '',
      fileName: '',
      fileSizeLabel: '',
      publisher: '',
      publicationDate: new Date().toISOString().slice(0, 10),
      sourceUrl: '',
      category: 'Market & Value Chain Study',
      nodeIds: [dataset.nodes[0]?.id || 'node-1'],
      abstractOrSummary: '',
    });
  };

  const openNewClaimModal = (docId?: string) => {
    setEditingClaim(null);
    const chosenDoc = dataset.documents.find((d) => d.id === docId) || dataset.documents[0];
    setClaimForm({
      claim: '',
      documentId: chosenDoc?.id || '',
      pageNumber: '',
      sourceUrl: chosenDoc?.sourceUrl || '',
      nodeIds: chosenDoc?.nodeIds || [dataset.nodes[0]?.id || 'node-1'],
      verificationStatus: 'Pending Verification',
      researchNotes: '',
    });
    setClaimModalOpen(true);
  };

  const openEditClaimModal = (c: EvidenceClaim) => {
    setEditingClaim(c);
    setClaimForm({
      claim: c.claim,
      documentId: c.documentId,
      pageNumber: c.pageNumber,
      sourceUrl: c.sourceUrl,
      nodeIds: c.nodeIds,
      verificationStatus: c.verificationStatus,
      researchNotes: c.researchNotes,
    });
    setClaimModalOpen(true);
  };

  const handleSaveClaim = (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimForm.claim.trim()) {
      notify('Evidence claim text is required', undefined, 'warning');
      return;
    }
    const doc = dataset.documents.find((d) => d.id === claimForm.documentId);
    const payload = {
      claim: claimForm.claim.trim(),
      documentId: claimForm.documentId,
      sourceDocumentTitle: doc?.title || 'Manual Source Entry',
      publisher: doc?.publisher || 'Unspecified',
      pageNumber: claimForm.pageNumber.trim() || 'Unspecified',
      sourceUrl: claimForm.sourceUrl.trim() || doc?.sourceUrl || '',
      nodeIds: claimForm.nodeIds,
      verificationStatus: claimForm.verificationStatus,
      researchNotes: claimForm.researchNotes.trim(),
      isDemoData: editingClaim ? editingClaim.isDemoData : false,
    };
    if (editingClaim) {
      updateClaim(editingClaim.id, payload);
    } else {
      addClaim(payload);
    }
    setClaimModalOpen(false);
  };

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dataset.documents.filter((d) => {
      if (filterNode !== 'all' && !d.nodeIds.includes(filterNode)) return false;
      if (
        q &&
        !d.title.toLowerCase().includes(q) &&
        !d.publisher.toLowerCase().includes(q) &&
        !d.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dataset.documents, search, filterNode]);

  const filteredClaims = useMemo(() => {
    const q = search.trim().toLowerCase();
    return dataset.claims.filter((c) => {
      if (filterNode !== 'all' && !c.nodeIds.includes(filterNode)) return false;
      if (filterClaimStatus !== 'all' && c.verificationStatus !== filterClaimStatus) return false;
      if (
        q &&
        !c.claim.toLowerCase().includes(q) &&
        !c.sourceDocumentTitle.toLowerCase().includes(q) &&
        !c.publisher.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [dataset.claims, search, filterNode, filterClaimStatus]);

  const nodeNames = (ids: string[]) =>
    ids.map((id) => dataset.nodes.find((n) => n.id === id)?.name || id).join(', ');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Evidence Library"
        subtitle="Manage source PDFs, citation metadata, and manual claim verification across the coconut value chain."
        showDemoTag
        demoLabel="LOCAL SIMULATION · NO AUTO EXTRACTION"
        actions={
          <>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              className="hidden"
              onChange={(e) => handleFileChosen(e.target.files?.[0])}
            />
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openNewClaimModal()}
            >
              <Plus className="w-3.5 h-3.5" />
              Log Evidence Claim
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setUploadModalOpen(true)}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload PDF Document
            </Button>
          </>
        }
      />

      {/* Explicit simulation notice */}
      <div className="bg-white border border-[#E2DFD7] rounded-md px-4 py-2.5 flex items-start sm:items-center gap-2.5 text-xs text-[#3F4541]">
        <Info className="w-4 h-4 text-[#1B4D3E] shrink-0 mt-0.5 sm:mt-0" />
        <span>
          <strong>Prototype Evidence Handling:</strong> Document uploads are simulated using frontend state and LocalStorage. Automated PDF parsing and claim extraction are intentionally disabled until the external <code className="font-mono text-[11px] bg-[#F3F1EB] px-1 rounded">ResearchEngineService</code> is connected.
        </span>
      </div>

      {/* Tabs + Search/Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="inline-flex rounded-[6px] border border-[#E2DFD7] bg-[#F3F1EB] p-0.5 w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('documents')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[4px] cursor-pointer ${
              activeTab === 'documents'
                ? 'bg-white text-[#1B4D3E] shadow-xs'
                : 'text-[#5B625D] hover:text-[#1A1D1B]'
            }`}
          >
            Source Documents ({dataset.documents.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('claims')}
            className={`px-3 py-1.5 text-xs font-medium rounded-[4px] cursor-pointer ${
              activeTab === 'claims'
                ? 'bg-white text-[#1B4D3E] shadow-xs'
                : 'text-[#5B625D] hover:text-[#1A1D1B]'
            }`}
          >
            Evidence Records / Claims ({dataset.claims.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[210px]">
            <Search className="w-3.5 h-3.5 text-[#7C837E] absolute left-2.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search documents or claims..."
              className="w-full h-8 pl-8 pr-2.5 text-xs rounded border border-[#E2DFD7] bg-white focus:border-[#1B4D3E] outline-none"
            />
          </div>

          <select
            value={filterNode}
            onChange={(e) => setFilterNode(e.target.value)}
            className="h-8 px-2.5 text-xs rounded border border-[#E2DFD7] bg-white outline-none"
          >
            <option value="all">All Nodes</option>
            {dataset.nodes.map((n) => (
              <option key={n.id} value={n.id}>
                {n.code} {n.name}
              </option>
            ))}
          </select>

          {activeTab === 'claims' && (
            <select
              value={filterClaimStatus}
              onChange={(e) => setFilterClaimStatus(e.target.value)}
              className="h-8 px-2.5 text-xs rounded border border-[#E2DFD7] bg-white outline-none"
            >
              <option value="all">All Verification Statuses</option>
              {CLAIM_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* TAB 1: SOURCE DOCUMENTS */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          {/* Quick dropzone trigger */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border border-dashed border-[#C9C4B8] hover:border-[#1B4D3E] rounded-md bg-white p-4 flex flex-col sm:flex-row items-center justify-between gap-3 cursor-pointer transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-md bg-[#EAF2EE] border border-[#C4D9CE] text-[#1B4D3E] flex items-center justify-center shrink-0">
                <Upload className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#1A1D1B]">
                  Select a local PDF or research file to catalog
                </div>
                <div className="text-[11px] text-[#5B625D]">
                  Files are catalogued in browser LocalStorage (simulated upload — no server upload or automatic OCR/LLM extraction).
                </div>
              </div>
            </div>
            <Button variant="secondary" size="sm">
              Choose File
            </Button>
          </div>

          {/* Document Listing */}
          <div className="bg-white border border-[#E2DFD7] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FAF9F6] border-b border-[#E2DFD7] text-[11px] font-semibold uppercase tracking-wider text-[#5B625D]">
                    <th className="py-2.5 px-3.5">Document Title</th>
                    <th className="py-2.5 px-3.5">Publisher & Date</th>
                    <th className="py-2.5 px-3.5">Category</th>
                    <th className="py-2.5 px-3.5">Associated Node</th>
                    <th className="py-2.5 px-3.5">Upload Date</th>
                    <th className="py-2.5 px-3.5">Processing Status</th>
                    <th className="py-2.5 px-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EEE8] text-xs">
                  {filteredDocs.map((doc) => (
                    <tr
                      key={doc.id}
                      onClick={() => setPreviewDoc(doc)}
                      className="hover:bg-[#FAF9F6] cursor-pointer align-top"
                    >
                      <td className="py-3 px-3.5 max-w-xs">
                        <div className="flex items-start gap-2">
                          <FileText className="w-4 h-4 text-[#1B4D3E] shrink-0 mt-0.5" />
                          <div>
                            <div className="font-medium text-[#1A1D1B]">{doc.title}</div>
                            <div className="text-[11px] font-mono text-[#7C837E] mt-0.5">
                              {doc.fileName} · {doc.fileSizeLabel}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3.5 text-[#3F4541]">
                        <div>{doc.publisher}</div>
                        <div className="text-[11px] font-mono text-[#7C837E]">
                          Pub: {doc.publicationDate || '—'}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 whitespace-nowrap">
                        <Badge tone="neutral">{doc.category}</Badge>
                      </td>
                      <td className="py-3 px-3.5 text-[#3F4541]">
                        {nodeNames(doc.nodeIds) || '—'}
                      </td>
                      <td className="py-3 px-3.5 font-mono text-[11px] text-[#5B625D] whitespace-nowrap">
                        {doc.uploadDate}
                      </td>
                      <td className="py-3 px-3.5">
                        <Badge tone={toneForResearchStatus(doc.processingStatus)}>
                          {doc.processingStatus}
                        </Badge>
                      </td>
                      <td
                        className="py-3 px-3.5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="p-1.5 text-[#5B625D] hover:text-[#1B4D3E] hover:bg-[#F3F1EB] rounded cursor-pointer"
                          title="Preview metadata"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteDocument(doc.id)}
                          className="p-1.5 text-[#5B625D] hover:text-[#9E2A2B] hover:bg-[#FDF0EF] rounded cursor-pointer ml-1"
                          title="Delete document"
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
        </div>
      )}

      {/* TAB 2: EVIDENCE CLAIMS */}
      {activeTab === 'claims' && (
        <div className="space-y-3">
          {filteredClaims.map((c) => (
            <div
              key={c.id}
              className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-2.5"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge tone={toneForResearchStatus(c.verificationStatus)}>
                    {c.verificationStatus}
                  </Badge>
                  {c.isDemoData && (
                    <DemoBadge label="DEMO CLAIM" show={dataset.settings.showDemoBadges} />
                  )}
                  <span className="text-[11px] font-mono text-[#5B625D]">
                    Page: {c.pageNumber}
                  </span>
                  <span className="text-[11px] text-[#5B625D]">
                    Node(s): <strong className="text-[#1A1D1B]">{nodeNames(c.nodeIds)}</strong>
                  </span>
                </div>

                {/* Quick manual verification actions */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => updateClaim(c.id, { verificationStatus: 'Verified' })}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] border border-[#C4D9CE] bg-[#EAF2EE] text-[#1B4D3E] hover:bg-[#DCEBE3] cursor-pointer"
                  >
                    <CheckCircle2 className="w-3 h-3" /> Verify
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateClaim(c.id, { verificationStatus: 'Insufficient Evidence' })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] border border-[#EAD6A4] bg-[#FDF6E7] text-[#8A5A00] hover:bg-[#F9ECCB] cursor-pointer"
                  >
                    <AlertTriangle className="w-3 h-3" /> Insufficient
                  </button>
                  <button
                    type="button"
                    onClick={() => updateClaim(c.id, { verificationStatus: 'Rejected' })}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded text-[11px] border border-[#ECC7C5] bg-[#FDF0EF] text-[#9E2A2B] hover:bg-[#F9DFDD] cursor-pointer"
                  >
                    <XCircle className="w-3 h-3" /> Reject
                  </button>
                  <Button variant="ghost" size="sm" onClick={() => openEditClaimModal(c)}>
                    Edit
                  </Button>
                  <button
                    type="button"
                    onClick={() => deleteClaim(c.id)}
                    className="p-1.5 text-[#5B625D] hover:text-[#9E2A2B] rounded cursor-pointer"
                    title="Delete claim"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-[13px] font-medium text-[#1A1D1B] leading-relaxed">{c.claim}</p>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 pt-2 border-t border-[#F0EEE8] text-[11.5px] text-[#5B625D]">
                <div className="truncate">
                  <span className="font-medium text-[#1A1D1B]">Source:</span>{' '}
                  {c.sourceDocumentTitle}
                </div>
                <div className="flex items-center gap-2 truncate">
                  <span>
                    <span className="font-medium text-[#1A1D1B]">Publisher:</span> {c.publisher}
                  </span>
                  {c.sourceUrl && (
                    <a
                      href={c.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[#1B4D3E] hover:underline inline-flex items-center gap-0.5 shrink-0"
                    >
                      Link <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div className="truncate">
                  <span className="font-medium text-[#1A1D1B]">Notes:</span>{' '}
                  {c.researchNotes || '—'}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Document Preview Modal */}
      <Modal
        open={!!previewDoc}
        onClose={() => setPreviewDoc(null)}
        title={previewDoc?.title || 'Document Preview'}
        subtitle={previewDoc ? `${previewDoc.publisher} · ${previewDoc.fileName}` : ''}
        size="xl"
        footer={
          previewDoc && (
            <>
              <select
                value={previewDoc.processingStatus}
                onChange={(e) => {
                  const st = e.target.value as DocumentProcessingStatus;
                  updateDocument(previewDoc.id, { processingStatus: st });
                  setPreviewDoc({ ...previewDoc, processingStatus: st });
                }}
                className="h-9 px-2.5 text-xs rounded border border-[#E2DFD7] bg-white mr-auto"
              >
                <option value="Uploaded (Manual Review Required)">
                  Uploaded (Manual Review Required)
                </option>
                <option value="Queued for Future Engine">Queued for Future Engine</option>
                <option value="Verified Source">Verified Source</option>
                <option value="Archived">Archived</option>
              </select>
              <Button
                variant="secondary"
                onClick={() => {
                  const id = previewDoc.id;
                  setPreviewDoc(null);
                  openNewClaimModal(id);
                }}
              >
                <Plus className="w-3.5 h-3.5" />
                Log Claim from Document
              </Button>
              <Button variant="primary" onClick={() => setPreviewDoc(null)}>
                Close
              </Button>
            </>
          )
        }
      >
        {previewDoc && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-2.5 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <div className="text-[#5B625D]">Category</div>
                <div className="font-medium text-[#1A1D1B] mt-0.5">{previewDoc.category}</div>
              </div>
              <div className="p-2.5 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <div className="text-[#5B625D]">Publication Date</div>
                <div className="font-mono text-[#1A1D1B] mt-0.5">
                  {previewDoc.publicationDate || '—'}
                </div>
              </div>
              <div className="p-2.5 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <div className="text-[#5B625D]">Upload Date</div>
                <div className="font-mono text-[#1A1D1B] mt-0.5">{previewDoc.uploadDate}</div>
              </div>
              <div className="p-2.5 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <div className="text-[#5B625D]">Associated Nodes</div>
                <div className="font-medium text-[#1A1D1B] mt-0.5">
                  {nodeNames(previewDoc.nodeIds)}
                </div>
              </div>
            </div>

            {previewDoc.sourceUrl && (
              <div className="flex items-center justify-between p-2.5 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                <span className="truncate font-mono text-[11px] text-[#3F4541]">
                  {previewDoc.sourceUrl}
                </span>
                <a
                  href={previewDoc.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#1B4D3E] hover:underline inline-flex items-center gap-1 shrink-0 ml-2 font-medium"
                >
                  Open Source URL <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            )}

            {/* Simulated PDF Preview Canvas */}
            <div className="border border-[#E2DFD7] rounded-md bg-[#FAF9F6] p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-[#E2DFD7] pb-2">
                <span className="font-mono text-[11px] text-[#5B625D]">
                  PDF PREVIEW PLACEHOLDER · {previewDoc.fileName}
                </span>
                <Badge tone={toneForResearchStatus(previewDoc.processingStatus)}>
                  {previewDoc.processingStatus}
                </Badge>
              </div>
              <p className="text-[13px] text-[#1A1D1B] leading-relaxed">
                {previewDoc.abstractOrSummary}
              </p>
              <p className="text-[11px] text-[#7C837E] italic">
                Note: Binary PDF rendering and automated extraction are simulated in this frontend prototype. Researchers log verified page-specific claims manually below.
              </p>
            </div>
          </div>
        )}
      </Modal>

      {/* Upload / Catalog Document Modal */}
      <Modal
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Catalog Source Document (Simulated Upload)"
        subtitle="Saves document metadata locally in browser storage without automated extraction."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setUploadModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleUploadSubmit}>
              Save Document to Library
            </Button>
          </>
        }
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
          <div className="flex items-center justify-between p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
            <div>
              <div className="font-medium text-[#1A1D1B]">
                {docForm.fileName ? `Selected: ${docForm.fileName} (${docForm.fileSizeLabel})` : 'No local file attached yet (optional)'}
              </div>
              <div className="text-[11px] text-[#5B625D]">
                Pick a PDF from your device or enter bibliographic metadata directly.
              </div>
            </div>
            <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
              Browse PDF
            </Button>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Document Title *</label>
            <input
              type="text"
              required
              value={docForm.title}
              onChange={(e) => setDocForm({ ...docForm, title: e.target.value })}
              className="w-full h-9 px-3 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Publisher</label>
              <input
                type="text"
                value={docForm.publisher}
                onChange={(e) => setDocForm({ ...docForm, publisher: e.target.value })}
                placeholder="e.g., ICAR-CPCRI, CDB, FAO"
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Publication Date</label>
              <input
                type="date"
                value={docForm.publicationDate}
                onChange={(e) => setDocForm({ ...docForm, publicationDate: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Category</label>
              <select
                value={docForm.category}
                onChange={(e) =>
                  setDocForm({ ...docForm, category: e.target.value as DocumentCategory })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                {DOC_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Source URL</label>
            <input
              type="url"
              value={docForm.sourceUrl}
              onChange={(e) => setDocForm({ ...docForm, sourceUrl: e.target.value })}
              placeholder="https://..."
              className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1.5">Associated Nodes</label>
            <div className="flex flex-wrap gap-1.5">
              {dataset.nodes.map((n) => {
                const selected = docForm.nodeIds.includes(n.id);
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() =>
                      setDocForm((prev) => ({
                        ...prev,
                        nodeIds: selected
                          ? prev.nodeIds.filter((id) => id !== n.id)
                          : [...prev.nodeIds, n.id],
                      }))
                    }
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
            <label className="block font-medium text-[#1A1D1B] mb-1">Summary / Notes</label>
            <textarea
              rows={3}
              value={docForm.abstractOrSummary}
              onChange={(e) => setDocForm({ ...docForm, abstractOrSummary: e.target.value })}
              className="w-full p-2.5 rounded border border-[#E2DFD7] outline-none"
            />
          </div>
        </form>
      </Modal>

      {/* Add / Edit Evidence Claim Modal */}
      <Modal
        open={claimModalOpen}
        onClose={() => setClaimModalOpen(false)}
        title={editingClaim ? 'Edit Evidence Claim' : 'Log Evidence Claim'}
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setClaimModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={handleSaveClaim}>
              Save Claim
            </Button>
          </>
        }
      >
        <form onSubmit={handleSaveClaim} className="space-y-4 text-xs">
          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Claim Statement *</label>
            <textarea
              rows={3}
              required
              value={claimForm.claim}
              onChange={(e) => setClaimForm({ ...claimForm, claim: e.target.value })}
              placeholder="State the exact empirical or qualitative claim grounded in the source document..."
              className="w-full p-2.5 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Source Document</label>
              <select
                value={claimForm.documentId}
                onChange={(e) => setClaimForm({ ...claimForm, documentId: e.target.value })}
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                {dataset.documents.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Page Number</label>
              <input
                type="text"
                value={claimForm.pageNumber}
                onChange={(e) => setClaimForm({ ...claimForm, pageNumber: e.target.value })}
                placeholder="e.g., p. 14–15"
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Verification Status</label>
              <select
                value={claimForm.verificationStatus}
                onChange={(e) =>
                  setClaimForm({
                    ...claimForm,
                    verificationStatus: e.target.value as EvidenceVerificationStatus,
                  })
                }
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                {CLAIM_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">Source URL</label>
              <input
                type="url"
                value={claimForm.sourceUrl}
                onChange={(e) => setClaimForm({ ...claimForm, sourceUrl: e.target.value })}
                className="w-full h-9 px-3 rounded border border-[#E2DFD7] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#1A1D1B] mb-1">Research Notes</label>
            <textarea
              rows={2}
              value={claimForm.researchNotes}
              onChange={(e) => setClaimForm({ ...claimForm, researchNotes: e.target.value })}
              className="w-full p-2.5 rounded border border-[#E2DFD7] outline-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
