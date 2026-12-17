import React, { useState, useRef } from 'react';
import {
  FlaskConical,
  Upload,
  Play,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  BookOpen,
  Info,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import {
  researchEngineService,
  ResearchQueryPlaceholderResult,
} from '../services/ResearchEngineService';
import { ResearchQueryCategory } from '../types/domain';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

const QUERY_CATEGORIES: ResearchQueryCategory[] = [
  'Crop Lifecycle',
  'Cultivation Practices',
  'Diseases and Pests',
  'Harvesting Methods',
  'Post-Harvest Handling',
  'Processing',
  'Storage',
  'Transportation',
  'Marketing',
  'Stakeholder Challenges',
  'Energy Requirements',
  'Enterprise Opportunities',
];

const SUGGESTED_CROPS = ['Coconut', 'Areca Nut', 'Coffee', 'Black Pepper', 'Turmeric', 'Banana', 'Mango'];

export const ResearchWorkspacePage: React.FC = () => {
  const { dataset, addDocument, addResearchQuery, updateSettings, navigateTo, notify } = usePlatform();

  const activeCrop = dataset.settings.activeCrop || 'Coconut';
  const [ingestNodeId, setIngestNodeId] = useState(dataset.nodes[3]?.id || dataset.nodes[0]?.id || 'node-1');
  const [ingestTitle, setIngestTitle] = useState('');
  const [ingestPublisher, setIngestPublisher] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [question, setQuestion] = useState('');
  const [queryCategory, setQueryCategory] = useState<ResearchQueryCategory>('Crop Lifecycle');
  const [queryNodeId, setQueryNodeId] = useState(dataset.nodes[3]?.id || dataset.nodes[0]?.id || 'node-1');
  const [lastResult, setLastResult] = useState<ResearchQueryPlaceholderResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const engineStatus = researchEngineService.getEngineStatus(
    dataset.settings.researchEngineEndpoint
  );

  const nodeDocs = dataset.documents.filter((d) => d.nodeIds.includes(ingestNodeId));
  const queryNode = dataset.nodes.find((n) => n.id === queryNodeId);

  const handleIngestFile = async (file: File | undefined) => {
    if (!file) return;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const newDoc = addDocument({
      title: ingestTitle.trim() || file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
      fileName: file.name,
      fileSizeLabel: sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`,
      publisher: ingestPublisher.trim() || 'Uploaded via Research Workspace',
      publicationDate: new Date().toISOString().slice(0, 10),
      sourceUrl: '',
      category: 'Market & Value Chain Study',
      nodeIds: [ingestNodeId],
      processingStatus: 'Queued for Future Engine',
      abstractOrSummary:
        'Catalogued in Research Workspace. Queued for future ResearchEngineService indexing.',
      isSimulatedUpload: true,
      isDemoData: false,
    });
    const res = await researchEngineService.ingestDocument({
      document: newDoc,
      nodeId: ingestNodeId,
    });
    setIngestTitle('');
    setIngestPublisher('');
    notify('Document Queued Locally', res.statusMessage, 'info');
  };

  const handleExecuteResearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) {
      notify('Enter a research question', 'Specify a question before running the query.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const relevantDocs = dataset.documents
        .filter((d) => d.nodeIds.includes(queryNodeId))
        .map((d) => d.id);

      const result = await researchEngineService.executeQuery({
        question: question.trim(),
        cropName: activeCrop,
        category: queryCategory,
        nodeId: queryNodeId,
        approvedDocumentIds: relevantDocs,
      });

      addResearchQuery(result.queryRecord);
      setLastResult(result);
      notify(
        'Research Engine Integration Pending',
        'Query logged locally. No synthetic findings were generated.',
        'warning'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Research Workspace"
        subtitle={`Crop-independent research environment (${activeCrop}) reserved for future ResearchEngineService integration. Strictly no synthetic AI outputs are generated in prototype mode.`}
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigateTo('evidence-library')}>
            <BookOpen className="w-3.5 h-3.5 text-[#1B4D3E]" />
            Open Evidence Library
          </Button>
        }
      />

      {/* D. Research Engine Status Banner */}
      <div className="bg-white border border-[#EAD6A4] rounded-md p-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-md bg-[#FDF6E7] border border-[#EAD6A4] text-[#8A5A00] flex items-center justify-center shrink-0">
              <Cpu className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[14px] font-semibold text-[#1A1D1B]">
                  {engineStatus.statusLabel}
                </h2>
                <Badge tone="amber">PLACEHOLDER SERVICE</Badge>
              </div>
              <p className="text-xs text-[#3F4541] mt-1 max-w-3xl leading-relaxed">
                {engineStatus.statusMessage}
              </p>
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {engineStatus.supportedTasks.map((task) => (
                  <span
                    key={task}
                    className="text-[11px] px-2 py-0.5 rounded bg-[#FAF9F6] border border-[#E2DFD7] text-[#5B625D]"
                  >
                    {task}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[11px] font-mono text-[#5B625D]">
              Interface: <span className="text-[#1A1D1B]">ResearchEngineService</span>
            </div>
            <div className="text-[11px] font-mono text-[#7C837E] mt-0.5">
              Endpoint: {engineStatus.endpointConfigured || 'Not configured'}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* A. Document Ingestion */}
        <div className="lg:col-span-5 bg-white border border-[#E2DFD7] rounded-md p-4 space-y-4">
          <div>
            <h3 className="text-[13px] font-semibold text-[#1A1D1B]">
              A. Document Ingestion
            </h3>
            <p className="text-xs text-[#5B625D] mt-0.5">
              Assign source documents to a coconut value-chain node and queue them for future processing.
            </p>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-medium text-[#1A1D1B] mb-1">
                Associated Coconut Value-Chain Node
              </label>
              <select
                value={ingestNodeId}
                onChange={(e) => setIngestNodeId(e.target.value)}
                className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
              >
                {dataset.nodes.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.code} · {n.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block font-medium text-[#1A1D1B] mb-1">
                  Document Title (optional)
                </label>
                <input
                  type="text"
                  value={ingestTitle}
                  onChange={(e) => setIngestTitle(e.target.value)}
                  placeholder="Uses filename if blank"
                  className="w-full h-8 px-2.5 rounded border border-[#E2DFD7] outline-none"
                />
              </div>
              <div>
                <label className="block font-medium text-[#1A1D1B] mb-1">Publisher</label>
                <input
                  type="text"
                  value={ingestPublisher}
                  onChange={(e) => setIngestPublisher(e.target.value)}
                  placeholder="e.g., CDB, ICAR-CPCRI"
                  className="w-full h-8 px-2.5 rounded border border-[#E2DFD7] outline-none"
                />
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.txt"
              className="hidden"
              onChange={(e) => handleIngestFile(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full border border-dashed border-[#C9C4B8] hover:border-[#1B4D3E] rounded-md py-4 px-3 bg-[#FAF9F6] text-center cursor-pointer transition-colors"
            >
              <Upload className="w-4 h-4 text-[#1B4D3E] mx-auto mb-1" />
              <div className="text-xs font-medium text-[#1A1D1B]">
                Upload Research Document (Local Queue)
              </div>
              <div className="text-[11px] text-[#5B625D]">
                Simulated ingestion · saves to Evidence Library
              </div>
            </button>
          </div>

          <div className="pt-2 border-t border-[#E2DFD7]">
            <div className="text-xs font-semibold text-[#1A1D1B] mb-2">
              Documents for Selected Node ({nodeDocs.length})
            </div>
            {nodeDocs.length === 0 ? (
              <p className="text-xs text-[#7C837E]">No documents mapped to this stage yet.</p>
            ) : (
              <div className="space-y-1.5 max-h-60 overflow-y-auto">
                {nodeDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-2 rounded bg-[#FAF9F6] border border-[#E2DFD7] flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <FileText className="w-3.5 h-3.5 text-[#1B4D3E] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="font-medium text-[#1A1D1B] truncate">{doc.title}</div>
                        <div className="text-[11px] text-[#5B625D] truncate">
                          {doc.publisher} · {doc.processingStatus}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* B. Research Query & C. Research Results */}
        <div className="lg:col-span-7 space-y-5">
          {/* B. Research Query */}
          <form
            onSubmit={handleExecuteResearch}
            className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-3.5"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[13px] font-semibold text-[#1A1D1B]">B. Research Query</h3>
                <p className="text-xs text-[#5B625D]">
                  Investigate crop-specific value-chain categories. Categories adapt to the selected crop and never assume universal solutions without evidence.
                </p>
              </div>
              <Badge tone="neutral">No Fake AI</Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-medium text-[#1A1D1B] mb-1">Selected Crop</label>
                <input
                  type="text"
                  list="research-crop-suggestions"
                  value={activeCrop}
                  onChange={(e) => updateSettings({ activeCrop: e.target.value })}
                  placeholder="Enter crop name..."
                  className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none focus:border-[#1B4D3E]"
                />
                <datalist id="research-crop-suggestions">
                  {SUGGESTED_CROPS.map((crop) => (
                    <option key={crop} value={crop} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-medium text-[#1A1D1B] mb-1">Research Category</label>
                <select
                  value={queryCategory}
                  onChange={(e) => setQueryCategory(e.target.value as ResearchQueryCategory)}
                  className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
                >
                  {QUERY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#1A1D1B] mb-1">Relevant Node</label>
                <select
                  value={queryNodeId}
                  onChange={(e) => setQueryNodeId(e.target.value)}
                  className="w-full h-9 px-2.5 rounded border border-[#E2DFD7] bg-white outline-none"
                >
                  {dataset.nodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.code} · {n.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-medium text-[#1A1D1B] mb-1">Research Question</label>
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="e.g., What empirical evidence exists in approved CDB or ICAR-CPCRI sources regarding climbing worker throughput and fall-injury rates during coconut harvesting?"
                className="w-full p-2.5 rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-[11px] text-[#5B625D] flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-[#1B4D3E]" />
                Target scope: {queryNode?.name} ({dataset.documents.filter((d) => d.nodeIds.includes(queryNodeId)).length} catalogued docs)
              </span>
              <Button variant="primary" size="sm" type="submit" disabled={submitting}>
                <Play className="w-3.5 h-3.5" />
                Execute Research
              </Button>
            </div>
          </form>

          {/* C. Research Results Placeholder */}
          <div className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[13px] font-semibold text-[#1A1D1B]">C. Research Results</h3>
                <p className="text-xs text-[#5B625D]">
                  Structured output slots for verified findings, page-numbered citations, and evidence gaps.
                </p>
              </div>
              <Badge tone="amber">Integration Pending</Badge>
            </div>

            {!lastResult ? (
              <EmptyState
                icon={<FlaskConical className="w-4 h-4" />}
                title="Research Engine Integration Pending"
                description="Future AI research will analyse uploaded agricultural documents to discover crop-specific problems, map value-chain stages & stakeholders, extract page-referenced evidence, detect conflicting findings, and present discoveries for researcher review. No automated findings are generated in prototype mode."
              />
            ) : (
              <div className="space-y-4 text-xs">
                <div className="p-3 rounded bg-[#FDF9EE] border border-[#E6DCB8] text-[#6B5010] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#8A5A00]" />
                  <div>
                    <div className="font-semibold">{lastResult.integrationNotice}</div>
                    <div className="mt-1">
                      Query queued: <span className="italic">"{lastResult.queryRecord.question}"</span>
                    </div>
                  </div>
                </div>

                {/* Placeholder Slots */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                    <div className="font-semibold text-[#1A1D1B] mb-1">
                      AI Problem Discovery & Findings Placeholder
                    </div>
                    <p className="text-[#7C837E]">
                      0 problems or findings extracted (awaiting connected ResearchEngineService to analyse documents, map stage &amp; stakeholders, and surface conflicts).
                    </p>
                  </div>
                  <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                    <div className="font-semibold text-[#1A1D1B] mb-1">
                      Evidence References & Source Pages
                    </div>
                    <p className="text-[#7C837E]">
                      Source document titles, page numbers, and duplicate/conflict flags will appear here once approved PDFs are analysed.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                    <div className="flex items-center gap-1.5 font-semibold text-[#1A1D1B] mb-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#5B625D]" />
                      Verification Indicators
                    </div>
                    <Badge tone="amber">Awaiting Engine & Human Review</Badge>
                  </div>

                  <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                    <div className="flex items-center gap-1.5 font-semibold text-[#1A1D1B] mb-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#8A5A00]" />
                      Missing Information Indicators
                    </div>
                    <ul className="space-y-1 text-[#5B625D] list-disc pl-4">
                      {lastResult.missingInformationIndicators.map((m, idx) => (
                        <li key={idx}>{m}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* Recent Queued Queries */}
            {dataset.researchQueries.length > 0 && (
              <div className="pt-3 border-t border-[#E2DFD7]">
                <div className="text-xs font-semibold text-[#1A1D1B] mb-2">
                  Locally Queued Query Log ({dataset.researchQueries.length})
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {dataset.researchQueries.map((rq) => (
                    <div
                      key={rq.id}
                      className="p-2.5 rounded bg-[#FAF9F6] border border-[#E2DFD7] flex items-start justify-between gap-2 text-xs"
                    >
                      <div>
                        <div className="font-medium text-[#1A1D1B]">{rq.question}</div>
                        <div className="text-[11px] text-[#5B625D] mt-0.5">
                          {rq.cropName ? `${rq.cropName} · ` : ''}{rq.category} · {dataset.nodes.find((n) => n.id === rq.nodeId)?.name || rq.nodeId}
                        </div>
                      </div>
                      <span className="text-[10.5px] font-mono text-[#7C837E] flex items-center gap-1 shrink-0">
                        <Clock className="w-3 h-3" /> Pending
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
