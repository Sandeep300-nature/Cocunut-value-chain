import React, { useState, useRef } from 'react';
import {
  FileText,
  Upload,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Info,
} from 'lucide-react';
import {
  DocxExtractionPreview,
  parseDocxForSolutionImport,
  applyConfirmedDocxImport,
} from '../../services/DocxImportService';
import { SolutionDataSnapshot } from '../../services/SolutionDataService';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';

interface DocxImportModalProps {
  open: boolean;
  onClose: () => void;
  snapshot: SolutionDataSnapshot;
  onConfirmImport: (
    nextSnapshot: SolutionDataSnapshot,
    summary: { climbersAdded: number; climbersUpdated: number; plansAdded: number; plansUpdated: number }
  ) => Promise<void>;
  focusType: 'climber' | 'harvest-planner';
}

export const DocxImportModal: React.FC<DocxImportModalProps> = ({
  open,
  onClose,
  snapshot,
  onConfirmImport,
  focusType,
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<DocxExtractionPreview | null>(null);
  const [showRawText, setShowRawText] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetState = () => {
    setSelectedFile(null);
    setParsing(false);
    setError(null);
    setPreview(null);
    setShowRawText(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileChosen = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setPreview(null);
    setSelectedFile(file);
    setParsing(true);
    try {
      const parsed = await parseDocxForSolutionImport(file, snapshot);
      setPreview(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to parse .docx file.');
    } finally {
      setParsing(false);
    }
  };

  const toggleClimberSelection = (tempId: string) => {
    if (!preview) return;
    setPreview({
      ...preview,
      proposedClimbers: preview.proposedClimbers.map((c) =>
        c.tempId === tempId ? { ...c, selected: !c.selected } : c
      ),
    });
  };

  const togglePlanSelection = (tempId: string) => {
    if (!preview) return;
    setPreview({
      ...preview,
      proposedHarvestPlans: preview.proposedHarvestPlans.map((p) =>
        p.tempId === tempId ? { ...p, selected: !p.selected } : p
      ),
    });
  };

  const selectedCount =
    (preview?.proposedClimbers.filter((c) => c.selected).length || 0) +
    (preview?.proposedHarvestPlans.filter((p) => p.selected).length || 0);

  const handleConfirm = async () => {
    if (!preview || selectedCount === 0) return;
    const { nextSnapshot, summary } = applyConfirmedDocxImport(snapshot, preview);
    await onConfirmImport(nextSnapshot, summary);
    resetState();
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import Word Document (.docx)"
      subtitle="Extract, validate, and preview Coconut Climber or Harvest Planner records before updating local data."
      size="xl"
      footer={
        <>
          <Button variant="secondary" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            variant="primary"
            disabled={!preview || selectedCount === 0 || parsing}
            onClick={handleConfirm}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Confirm & Import ({selectedCount})
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <input
          ref={fileInputRef}
          type="file"
          accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          className="hidden"
          aria-label="Browse DOCX document"
          onChange={(e) => handleFileChosen(e.target.files?.[0])}
        />

        {/* Upload Dropzone */}
        <div
          onClick={() => fileInputRef.current?.click()}
          className="border border-dashed border-[#C9C4B8] hover:border-[#1B4D3E] rounded-md bg-[#FAF9F6] p-5 text-center cursor-pointer transition-colors"
        >
          <Upload className="w-5 h-5 text-[#1B4D3E] mx-auto mb-2" />
          <div className="font-semibold text-[#1A1D1B]">
            {selectedFile ? `Selected: ${selectedFile.name}` : 'Select a Word document (.docx) to inspect'}
          </div>
          <p className="text-[11px] text-[#5B625D] mt-1">
            Nothing is imported or overwritten until you review the preview and confirm.
          </p>
        </div>

        {/* Supported Structure Guide */}
        {!preview && !parsing && (
          <div className="bg-white border border-[#E2DFD7] rounded p-3.5 space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-[#1A1D1B]">
              <Info className="w-3.5 h-3.5 text-[#1B4D3E]" />
              Expected .docx Key-Value or Table Format
            </div>
            <p className="text-[#5B625D] leading-relaxed">
              {focusType === 'climber'
                ? 'Include a table or Key: Value paragraphs with fields such as Name, Location, Contact Number, Availability, Service Type, Experience, and Approximate Charge.'
                : 'Include a table or Key: Value paragraphs with fields such as Farm Location, Palm Count, Expected Harvest Date (YYYY-MM-DD), Estimated Quantity, Climber, Collection Arrangement, Transport, and Harvest Status.'}
            </p>
          </div>
        )}

        {parsing && (
          <div className="p-6 text-center text-[#5B625D] flex items-center justify-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-[#1B4D3E]" />
            <span>Extracting text and tables from Word document...</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded bg-[#FDF0EF] border border-[#ECC7C5] text-[#9E2A2B] flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {preview && (
          <div className="space-y-4">
            {/* Global warnings */}
            {preview.globalWarnings.length > 0 && (
              <div className="p-3 rounded bg-[#FDF9EE] border border-[#E6DCB8] text-[#6B5010] space-y-1">
                {preview.globalWarnings.map((w, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#8A5A00]" />
                    <span>{w}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Extracted Climbers Preview */}
            {preview.proposedClimbers.length > 0 && (
              <div className="space-y-2">
                <div className="font-semibold text-[#1A1D1B]">
                  Extracted Coconut Climber Records ({preview.proposedClimbers.length})
                </div>
                {preview.proposedClimbers.map((item) => (
                  <div
                    key={item.tempId}
                    className={`p-3 rounded border space-y-2 ${
                      item.selected ? 'bg-[#EAF2EE]/45 border-[#C4D9CE]' : 'bg-[#FAF9F6] border-[#E2DFD7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#1A1D1B]">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => toggleClimberSelection(item.tempId)}
                          className="accent-[#1B4D3E]"
                        />
                        <span>{item.record.name}</span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={item.action === 'UPDATE' ? 'amber' : 'forest'}>
                          {item.action === 'UPDATE' ? 'Update Existing' : 'New Record'}
                        </Badge>
                        {item.missingFields.length > 0 && (
                          <Badge tone="red">{item.missingFields.length} Missing</Badge>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-[#3F4541]">
                      <div><strong>Location:</strong> {item.record.location}</div>
                      <div><strong>Availability:</strong> {item.record.availability}</div>
                      <div><strong>Service:</strong> {item.record.serviceType}</div>
                      <div><strong>Contact:</strong> {item.record.contactNumber}</div>
                    </div>

                    {(item.missingFields.length > 0 || item.warnings.length > 0) && (
                      <div className="text-[11px] text-[#8A5A00] bg-[#FDF9EE] border border-[#E6DCB8] rounded p-2 space-y-0.5">
                        {item.missingFields.map((m, i) => (
                          <div key={`m-${i}`}>• Missing field flagged: {m}</div>
                        ))}
                        {item.warnings.map((w, i) => (
                          <div key={`w-${i}`}>• {w}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Extracted Harvest Plans Preview */}
            {preview.proposedHarvestPlans.length > 0 && (
              <div className="space-y-2">
                <div className="font-semibold text-[#1A1D1B]">
                  Extracted Harvest Planner Schedules ({preview.proposedHarvestPlans.length})
                </div>
                {preview.proposedHarvestPlans.map((item) => (
                  <div
                    key={item.tempId}
                    className={`p-3 rounded border space-y-2 ${
                      item.selected ? 'bg-[#EAF2EE]/45 border-[#C4D9CE]' : 'bg-[#FAF9F6] border-[#E2DFD7]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#1A1D1B]">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => togglePlanSelection(item.tempId)}
                          className="accent-[#1B4D3E]"
                        />
                        <span>{item.record.farmLocation}</span>
                      </label>
                      <div className="flex items-center gap-1.5">
                        <Badge tone={item.action === 'UPDATE' ? 'amber' : 'forest'}>
                          {item.action === 'UPDATE' ? 'Update Existing' : 'New Schedule'}
                        </Badge>
                        {item.missingFields.length > 0 && (
                          <Badge tone="red">{item.missingFields.length} Missing</Badge>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-[#3F4541]">
                      <div><strong>Palms:</strong> {item.record.palmCount || 'Missing'}</div>
                      <div><strong>Harvest Date:</strong> {item.record.expectedHarvestDate || 'Missing'}</div>
                      <div><strong>Est. Nuts:</strong> {item.record.estimatedQuantity || 'Missing'}</div>
                      <div><strong>Status:</strong> {item.record.harvestStatus}</div>
                    </div>

                    {(item.missingFields.length > 0 || item.warnings.length > 0) && (
                      <div className="text-[11px] text-[#8A5A00] bg-[#FDF9EE] border border-[#E6DCB8] rounded p-2 space-y-0.5">
                        {item.missingFields.map((m, i) => (
                          <div key={`m-${i}`}>• Missing field flagged: {m}</div>
                        ))}
                        {item.warnings.map((w, i) => (
                          <div key={`w-${i}`}>• {w}</div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Toggle raw extracted text */}
            <div>
              <button
                type="button"
                onClick={() => setShowRawText((v) => !v)}
                className="text-[11px] text-[#1B4D3E] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                {showRawText ? 'Hide raw extracted text' : 'Inspect raw extracted document text'}
              </button>
              {showRawText && (
                <pre className="mt-2 p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7] text-[11px] font-mono whitespace-pre-wrap max-h-48 overflow-y-auto text-[#3F4541]">
                  {preview.rawTextPreview || '(Empty)'}
                </pre>
              )}
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
