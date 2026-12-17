import React, { useState, useEffect } from 'react';
import {
  FileText,
  Save,
  Eye,
  Download,
  AlertTriangle,
  CheckCircle2,
  BookOpen,
  Plus,
  X,
  ShieldAlert,
  Printer,
} from 'lucide-react';
import { usePlatform } from '../context/PlatformContext';
import { ReportSection, ReportSectionStatus } from '../types/domain';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge, DemoBadge, toneForResearchStatus } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';

export const ReportsPage: React.FC = () => {
  const {
    dataset,
    selectedReportSectionId,
    setSelectedReportSectionId,
    updateReportSection,
    navigateTo,
    notify,
  } = usePlatform();

  const sortedSections = [...dataset.reportSections].sort((a, b) => a.order - b.order);
  const activeSection: ReportSection =
    sortedSections.find((s) => s.id === selectedReportSectionId) || sortedSections[0];

  const [draftContent, setDraftContent] = useState(activeSection.content);
  const [draftStatus, setDraftStatus] = useState<ReportSectionStatus>(activeSection.status);
  const [draftMissing, setDraftMissing] = useState<string[]>(activeSection.missingInfoItems);
  const [draftEvidenceIds, setDraftEvidenceIds] = useState<string[]>(
    activeSection.linkedEvidenceIds
  );
  const [newMissingItem, setNewMissingItem] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    setDraftContent(activeSection.content);
    setDraftStatus(activeSection.status);
    setDraftMissing(activeSection.missingInfoItems);
    setDraftEvidenceIds(activeSection.linkedEvidenceIds);
  }, [activeSection.id, activeSection.updatedAt]);

  // Determine whether section has unverified warning:
  // true if no verified evidence is linked OR if any linked claim is not Verified OR missing items remain
  const attachedClaims = dataset.claims.filter((c) => draftEvidenceIds.includes(c.id));
  const hasVerifiedClaim = attachedClaims.some((c) => c.verificationStatus === 'Verified');
  const hasUnverifiedClaims = attachedClaims.some((c) => c.verificationStatus !== 'Verified');
  const computedUnverifiedWarning =
    !hasVerifiedClaim || hasUnverifiedClaims || draftMissing.length > 0;

  const handleSave = () => {
    updateReportSection(activeSection.id, {
      content: draftContent,
      status: draftStatus,
      missingInfoItems: draftMissing,
      linkedEvidenceIds: draftEvidenceIds,
      hasUnverifiedWarning: computedUnverifiedWarning,
    });
  };

  const handleAddMissingItem = () => {
    const trimmed = newMissingItem.trim();
    if (!trimmed) return;
    setDraftMissing((prev) => [...prev, trimmed]);
    setNewMissingItem('');
  };

  const toggleEvidenceLink = (claimId: string) => {
    setDraftEvidenceIds((prev) =>
      prev.includes(claimId) ? prev.filter((id) => id !== claimId) : [...prev, claimId]
    );
  };

  const insertCitationIntoEditor = (claimId: string) => {
    const claim = dataset.claims.find((c) => c.id === claimId);
    if (!claim) return;
    const tag = `\n[Ref: ${claim.publisher}, "${claim.sourceDocumentTitle}", Page ${claim.pageNumber} — Status: ${claim.verificationStatus}]`;
    setDraftContent((prev) => prev + tag);
    if (!draftEvidenceIds.includes(claimId)) {
      setDraftEvidenceIds((prev) => [...prev, claimId]);
    }
    notify('Citation reference inserted', 'Verify page numbers before marking Reviewed.', 'info');
  };

  const handleExportPdfDemo = () => {
    setPreviewOpen(true);
    notify(
      'Export PDF (Frontend Demonstration)',
      'Opened formatted ASIP B18 print preview. Use "Print / Save as PDF" in the preview dialog.',
      'info'
    );
  };

  const reviewedCount = sortedSections.filter((s) => s.status === 'Reviewed').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="ASIP B18 Report Editor"
        subtitle="Ten-section structured research report for Coconut Value Chain in collaboration with SELCO Foundation."
        showDemoTag
        demoLabel={`${reviewedCount}/${sortedSections.length} REVIEWED`}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => setPreviewOpen(true)}>
              <Eye className="w-3.5 h-3.5" />
              Report Preview
            </Button>
            <Button variant="secondary" size="sm" onClick={handleExportPdfDemo}>
              <Download className="w-3.5 h-3.5" />
              Export PDF (Demo)
            </Button>
            <Button variant="primary" size="sm" onClick={handleSave}>
              <Save className="w-3.5 h-3.5" />
              Save Section
            </Button>
          </>
        }
      />

      {/* Three-Pane ASIP B18 Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Section Navigation */}
        <div className="lg:col-span-3 bg-white border border-[#E2DFD7] rounded-md overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-[#E2DFD7] bg-[#FAF9F6]">
            <div className="text-xs font-semibold text-[#1A1D1B]">
              ASIP B18 Structure (10 Sections)
            </div>
            <div className="text-[11px] text-[#5B625D]">
              Select a section to edit manually
            </div>
          </div>
          <div className="divide-y divide-[#F0EEE8]">
            {sortedSections.map((sec) => {
              const isSelected = sec.id === activeSection.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => setSelectedReportSectionId(sec.id)}
                  className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EAF2EE]/80 border-l-2 border-l-[#1B4D3E]'
                      : 'hover:bg-[#FAF9F6]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#1A1D1B] truncate">
                      <span className="font-mono text-[#5B625D] mr-1.5">{sec.order}.</span>
                      {sec.title}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <Badge tone={sec.status === 'Reviewed' ? 'forest' : 'neutral'}>
                        {sec.status}
                      </Badge>
                      {sec.missingInfoItems.length > 0 && (
                        <span className="text-[10px] font-mono text-[#8A5A00]">
                          {sec.missingInfoItems.length} gaps
                        </span>
                      )}
                    </div>
                  </div>
                  {sec.hasUnverifiedWarning && (
                    <span title="Contains unverified or incomplete evidence">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#C28A1A] shrink-0" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Main Report Editor */}
        <div className="lg:col-span-6 space-y-4">
          {/* Unverified Warning Banner */}
          {computedUnverifiedWarning && (
            <div className="bg-[#FDF9EE] border border-[#E6DCB8] rounded-md px-4 py-3 flex items-start gap-2.5 text-xs text-[#6B5010]">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-[#8A5A00]" />
              <div>
                <div className="font-semibold">
                  Verification Warning: Section contains unverified information or open evidence gaps
                </div>
                <p className="mt-0.5 leading-relaxed">
                  Do not treat provisional scoping text as verified findings. Attach at least one <strong>Verified</strong> evidence claim and resolve missing information items before finalizing for ASIP B18 / SELCO submission.
                </p>
              </div>
            </div>
          )}

          <div className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2DFD7]">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs text-[#1B4D3E] font-semibold">
                    SECTION {String(activeSection.order).padStart(2, '0')}
                  </span>
                  <h2 className="text-[15px] font-semibold text-[#1A1D1B]">
                    {activeSection.title}
                  </h2>
                  <DemoBadge label="MANUAL EDITOR" show={dataset.settings.showDemoBadges} />
                </div>
                <p className="text-xs text-[#5B625D] mt-1">{activeSection.promptGuide}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <select
                  value={draftStatus}
                  onChange={(e) => setDraftStatus(e.target.value as ReportSectionStatus)}
                  className="h-8 px-2.5 text-xs rounded border border-[#E2DFD7] bg-white font-medium outline-none"
                >
                  <option value="Draft">Draft</option>
                  <option value="Reviewed">Reviewed</option>
                </select>
              </div>
            </div>

            {/* Report Synthesis Distinction Guide */}
            <div className="bg-[#FAF9F6] border border-[#E2DFD7] rounded p-2.5 text-[11px] text-[#5B625D] space-y-1.5">
              <div className="font-semibold text-[#1A1D1B]">
                Evidence Distinction Standard ({dataset.settings.activeCrop || 'Coconut'})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Research Findings',
                  'Identified Problems',
                  'Existing Technologies & Practices',
                  'Potential Opportunities',
                  'Evidence-Backed Recommendations',
                  'Missing Information',
                ].map((tag) => (
                  <span
                    key={tag}
                    className="px-2 py-0.5 rounded bg-white border border-[#E2DFD7] text-[#3F4541]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              {activeSection.key === 'technology-interventions' && (
                <p className="text-[#8A5A00]">
                  Do not force predefined interventions into this section unless verified evidence in the Evidence Library directly supports them.
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-[#1A1D1B]">
                  Section Narrative (Manual Editing Only — No Auto-Generated Figures)
                </label>
                <span className="text-[11px] font-mono text-[#7C837E]">
                  Last saved: {activeSection.updatedAt}
                </span>
              </div>
              <textarea
                rows={15}
                value={draftContent}
                onChange={(e) => setDraftContent(e.target.value)}
                className="w-full p-3 text-[13px] text-[#1A1D1B] rounded border border-[#E2DFD7] focus:border-[#1B4D3E] outline-none leading-relaxed font-sans"
                placeholder="Write evidence-backed findings for this ASIP B18 section..."
              />
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-[#5B625D]">
                Changes persist locally when saved.
              </span>
              <Button variant="primary" size="sm" onClick={handleSave}>
                <Save className="w-3.5 h-3.5" />
                Save Section
              </Button>
            </div>
          </div>
        </div>

        {/* Right Panel: Evidence Reference Panel + Missing Info Indicators */}
        <div className="lg:col-span-3 space-y-4">
          {/* Missing Information Indicators */}
          <div className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1D1B]">
                <AlertTriangle className="w-3.5 h-3.5 text-[#8A5A00]" />
                Missing Information ({draftMissing.length})
              </div>
            </div>

            {draftMissing.length === 0 ? (
              <div className="flex items-center gap-1.5 text-xs text-[#1B4D3E]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                No open missing-information flags.
              </div>
            ) : (
              <div className="space-y-1.5">
                {draftMissing.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-2 p-2 rounded bg-[#FDF9EE] border border-[#E6DCB8] text-[11.5px] text-[#6B5010]"
                  >
                    <span>{item}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftMissing((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-[#8A5A00] hover:text-[#1A1D1B] shrink-0 cursor-pointer"
                      title="Mark resolved"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-1.5 pt-1">
              <input
                type="text"
                value={newMissingItem}
                onChange={(e) => setNewMissingItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddMissingItem();
                  }
                }}
                placeholder="Flag missing data gap..."
                className="flex-1 h-8 px-2 text-xs rounded border border-[#E2DFD7] outline-none"
              />
              <Button variant="secondary" size="sm" onClick={handleAddMissingItem}>
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {/* Evidence Reference Panel */}
          <div className="bg-white border border-[#E2DFD7] rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1D1B]">
                <BookOpen className="w-3.5 h-3.5 text-[#1B4D3E]" />
                Evidence Reference Panel
              </div>
              <button
                type="button"
                onClick={() => navigateTo('evidence-library')}
                className="text-[11px] text-[#1B4D3E] hover:underline cursor-pointer"
              >
                Library
              </button>
            </div>

            <p className="text-[11px] text-[#5B625D]">
              Attach verified or pending claims to ground this section, or insert a citation tag manually.
            </p>

            <div className="space-y-2 max-h-[380px] overflow-y-auto">
              {dataset.claims.map((claim) => {
                const attached = draftEvidenceIds.includes(claim.id);
                return (
                  <div
                    key={claim.id}
                    className={`p-2.5 rounded border text-[11.5px] space-y-1.5 ${
                      attached
                        ? 'bg-[#EAF2EE]/55 border-[#C4D9CE]'
                        : 'bg-[#FAF9F6] border-[#E2DFD7]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <Badge tone={toneForResearchStatus(claim.verificationStatus)}>
                        {claim.verificationStatus}
                      </Badge>
                      <span className="font-mono text-[10px] text-[#5B625D]">
                        p. {claim.pageNumber}
                      </span>
                    </div>
                    <p className="text-[#1A1D1B] leading-snug">{claim.claim}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => toggleEvidenceLink(claim.id)}
                        className="text-[11px] font-medium text-[#1B4D3E] hover:underline cursor-pointer"
                      >
                        {attached ? 'Detach' : 'Attach to section'}
                      </button>
                      <button
                        type="button"
                        onClick={() => insertCitationIntoEditor(claim.id)}
                        className="text-[11px] text-[#5B625D] hover:text-[#1A1D1B] hover:underline cursor-pointer"
                      >
                        Insert ref
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Full ASIP B18 Report Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="ASIP B18 Report Preview — Coconut Value Chain"
        subtitle="SELCO Foundation Collaboration · Frontend Print/PDF Demonstration"
        size="xl"
        footer={
          <>
            <Button variant="secondary" onClick={() => setPreviewOpen(false)}>
              Close Preview
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                window.print();
              }}
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save as PDF (Demo)
            </Button>
          </>
        }
      >
        <div className="space-y-6 text-[#1A1D1B]">
          <div className="border-b border-[#E2DFD7] pb-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-[#1B4D3E]" />
                <h2 className="text-base font-semibold">
                  {dataset.settings.projectCode}: {dataset.settings.projectTitle}
                </h2>
              </div>
              <Badge tone="amber">PROTOTYPE / UNVERIFIED DRAFT</Badge>
            </div>
            <p className="text-xs text-[#5B625D] mt-1">
              Partner: {dataset.settings.partnerOrganization} · Author: {dataset.settings.researcherName}
            </p>
          </div>

          {sortedSections.map((sec) => {
            const contentToShow =
              sec.id === activeSection.id ? draftContent : sec.content;
            const statusToShow =
              sec.id === activeSection.id ? draftStatus : sec.status;
            return (
              <section key={sec.id} className="space-y-2 border-b border-[#F0EEE8] pb-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-semibold text-[#1B4D3E]">
                    {sec.order}. {sec.title}
                  </h3>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={statusToShow === 'Reviewed' ? 'forest' : 'neutral'}>
                      {statusToShow}
                    </Badge>
                    {sec.hasUnverifiedWarning && (
                      <Badge tone="amber">Unverified Draft</Badge>
                    )}
                  </div>
                </div>
                <div className="text-[13px] text-[#2C312E] whitespace-pre-wrap leading-relaxed">
                  {contentToShow}
                </div>
              </section>
            );
          })}
        </div>
      </Modal>
    </div>
  );
};
