import React, { useState, useRef, useEffect } from 'react';
import {
  Upload,
  Image as ImageIcon,
  FileText,
  Trash2,
  RefreshCw,
  ScanSearch,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  XCircle,
  Loader2,
  Cpu,
  Info,
} from 'lucide-react';
import {
  coconutHealthInferenceService,
  CoconutHealthClass,
  InferenceResponse,
} from '../../services/CoconutHealthInferenceService';
import { usePlatform } from '../../context/PlatformContext';
import { PageHeader } from '../ui/PageHeader';
import { Button } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { ProgressBar } from '../ui/ProgressBar';

export const CoconutHealthDetectionPanel: React.FC = () => {
  const { notify } = usePlatform();

  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [photoDims, setPhotoDims] = useState<{ width: number; height: number } | null>(null);
  const [photoDragActive, setPhotoDragActive] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfDragActive, setPdfDragActive] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  const [analysing, setAnalysing] = useState(false);
  const [inferenceResponse, setInferenceResponse] = useState<InferenceResponse | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);

  const [systemStatus, setSystemStatus] = useState(() =>
    coconutHealthInferenceService.getSystemStatus()
  );

  useEffect(() => {
    let active = true;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    const refreshStatus = async () => {
      const status = await coconutHealthInferenceService.checkLiveStatus();
      if (!active) return;
      setSystemStatus(status);
      if (status.connectionState === 'warming_up') {
        retryTimer = setTimeout(refreshStatus, 3000);
      }
    };

    refreshStatus();
    return () => {
      active = false;
      if (retryTimer) clearTimeout(retryTimer);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  const formatSize = (bytes: number) => {
    if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  };

  const handleSelectPhoto = (file: File | undefined) => {
    if (!file) return;
    const validation = coconutHealthInferenceService.validateImageFile(file);
    if (!validation.valid) {
      setPhotoError(validation.error || 'Invalid image file.');
      notify('Unsupported image format', validation.error, 'warning');
      return;
    }

    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setPhotoFile(file);
    setPhotoPreviewUrl(objectUrl);
    setPhotoDims(null);
    setPhotoError(null);
    setInferenceResponse(null);
  };

  const handleRemovePhoto = () => {
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    setPhotoDims(null);
    setPhotoError(null);
    setInferenceResponse(null);
    if (photoInputRef.current) {
      photoInputRef.current.value = '';
    }
  };

  const handleSelectPdf = (file: File | undefined) => {
    if (!file) return;
    const isPdf =
      file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
    if (!isPdf) {
      const msg = `Unsupported document "${file.name}". Please upload a PDF (.pdf) file.`;
      setPdfError(msg);
      notify('Unsupported document format', msg, 'warning');
      return;
    }
    if (file.size === 0) {
      setPdfError('The selected PDF file is empty.');
      return;
    }
    setPdfFile(file);
    setPdfError(null);
  };

  const handleRemovePdf = () => {
    setPdfFile(null);
    setPdfError(null);
    if (pdfInputRef.current) {
      pdfInputRef.current.value = '';
    }
  };

  const handleAnalyseCoconut = async () => {
    if (!photoFile) {
      const msg = 'Please upload a coconut photograph (JPG, JPEG, PNG, or WEBP) before analysing.';
      setPhotoError(msg);
      notify('Photo required', msg, 'warning');
      return;
    }

    setPhotoError(null);
    setAnalysing(true);
    try {
      const response = await coconutHealthInferenceService.analyseCoconutImage(photoFile);
      setInferenceResponse(response);
      if (response.status === 'MODEL_UNAVAILABLE') {
        notify('Inference service unavailable', response.message, 'warning');
      } else if (response.status === 'ERROR') {
        notify('Analysis failed', response.message, 'error');
      }
    } finally {
      setAnalysing(false);
    }
  };

  const renderClassificationBadge = (classification: CoconutHealthClass) => {
    if (classification === 'HEALTHY') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-[#EAF2EE] text-[#1B4D3E] border border-[#C4D9CE]">
          <CheckCircle2 className="w-3.5 h-3.5" />
          HEALTHY
        </span>
      );
    }
    if (classification === 'DISEASED') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-[#FDF0EF] text-[#9E2A2B] border border-[#ECC7C5]">
          <XCircle className="w-3.5 h-3.5" />
          DISEASED
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-semibold bg-[#FDF6E7] text-[#8A5A00] border border-[#EAD6A4]">
        <HelpCircle className="w-3.5 h-3.5" />
        UNCERTAIN
      </span>
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Coconut Health Detection"
        subtitle="Upload a coconut photograph or supporting document to analyse its condition using our coconut intelligence system."
        actions={
          <Badge
            tone={
              systemStatus.connectionState === 'connected'
                ? 'forest'
                : systemStatus.connectionState === 'warming_up'
                  ? 'amber'
                  : 'neutral'
            }
          >
            {systemStatus.connectionState === 'connected'
              ? `Experimental Model v${systemStatus.activeVersion || '1.1'} Ready`
              : systemStatus.connectionState === 'warming_up'
                ? 'Server Warming Up...'
                : systemStatus.connectionState === 'unconfigured'
                  ? 'API URL Not Configured'
                  : 'Inference Service Offline'}
          </Badge>
        }
      />

      {/* Honest coconut-ai model status strip */}
      <div className="bg-white border border-[#E2DFD7] rounded-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
        <div className="flex items-start sm:items-center gap-2.5 text-[#3F4541]">
          <Cpu
            className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${
              systemStatus.connectionState === 'connected'
                ? 'text-[#1B4D3E]'
                : systemStatus.connectionState === 'warming_up'
                  ? 'text-[#8A5A00]'
                  : 'text-[#8A5A00]'
            }`}
          />
          <span>
            <strong>AI Engine Status ({systemStatus.runtimeStack}):</strong>{' '}
            {systemStatus.connectionState === 'connected'
              ? `${systemStatus.modelName} v${systemStatus.activeVersion} active (EXPERIMENTAL${systemStatus.datasetSummaryText ? ` · ${systemStatus.datasetSummaryText}` : ''})${systemStatus.inferenceEndpointConfigured ? ` via ${systemStatus.inferenceEndpointConfigured}` : ''}.`
              : systemStatus.blockingReason}
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#5B625D] shrink-0">
          {systemStatus.architecture}
        </span>
      </div>

      {/* Upload Cards Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* A. Photo Upload */}
        <div className="lg:col-span-7 bg-white border border-[#E2DFD7] rounded-md p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[14px] font-semibold text-[#1A1D1B] flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#1B4D3E]" />
                Coconut Photograph Upload
              </h2>
              <p className="text-xs text-[#5B625D] mt-0.5">
                Accepts JPG, JPEG, PNG, and WEBP images for visual health classification.
              </p>
            </div>
            {photoFile && (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => photoInputRef.current?.click()}
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Replace
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleRemovePhoto}
                  aria-label="Remove uploaded image"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remove
                </Button>
              </div>
            )}
          </div>

          <input
            ref={photoInputRef}
            type="file"
            accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
            className="hidden"
            aria-label="Browse coconut photograph"
            onChange={(e) => handleSelectPhoto(e.target.files?.[0])}
          />

          {!photoFile ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setPhotoDragActive(true);
              }}
              onDragLeave={() => setPhotoDragActive(false)}
              onDrop={(e) => {
                e.preventDefault();
                setPhotoDragActive(false);
                handleSelectPhoto(e.dataTransfer.files?.[0]);
              }}
              onClick={() => photoInputRef.current?.click()}
              className={`border border-dashed rounded-md px-6 py-10 text-center cursor-pointer transition-colors ${
                photoDragActive
                  ? 'border-[#1B4D3E] bg-[#EAF2EE]/55'
                  : 'border-[#C9C4B8] bg-[#FAF9F6] hover:border-[#1B4D3E]'
              }`}
            >
              <div className="w-10 h-10 rounded-md bg-[#EAF2EE] border border-[#C4D9CE] text-[#1B4D3E] flex items-center justify-center mx-auto mb-3">
                <Upload className="w-5 h-5" />
              </div>
              <div className="text-[13px] font-semibold text-[#1A1D1B]">
                Drag and drop a coconut photograph here
              </div>
              <p className="text-xs text-[#5B625D] mt-1">
                or click to browse files · Supported formats: JPG, JPEG, PNG, WEBP
              </p>
              <div className="mt-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    photoInputRef.current?.click();
                  }}
                >
                  Browse Files
                </Button>
              </div>
            </div>
          ) : (
            <div className="border border-[#E2DFD7] rounded-md bg-[#FAF9F6] p-4 space-y-3">
              {photoPreviewUrl && (
                <div className="bg-white border border-[#E2DFD7] rounded overflow-hidden flex items-center justify-center max-h-80">
                  <img
                    src={photoPreviewUrl}
                    alt={`Uploaded preview: ${photoFile.name}`}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      setPhotoDims({ width: img.naturalWidth, height: img.naturalHeight });
                    }}
                    className="max-h-72 w-auto object-contain"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                <div className="font-medium text-[#1A1D1B] truncate max-w-sm">
                  {photoFile.name}
                </div>
                <div className="flex items-center gap-3 font-mono text-[11px] text-[#5B625D]">
                  {photoDims && (
                    <span>
                      {photoDims.width}×{photoDims.height} px
                    </span>
                  )}
                  <span>{formatSize(photoFile.size)}</span>
                </div>
              </div>
            </div>
          )}

          {photoError && (
            <div className="p-2.5 rounded bg-[#FDF0EF] border border-[#ECC7C5] text-xs text-[#9E2A2B] flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{photoError}</span>
            </div>
          )}

          {/* C. Primary Analyse Button */}
          <div className="pt-2 border-t border-[#F0EEE8] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-[11px] text-[#5B625D]">
              Image is validated before inference and processed via TensorFlow.js (MobileNetV2).
            </span>
            <Button
              variant="primary"
              onClick={handleAnalyseCoconut}
              disabled={analysing}
            >
              {analysing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analysing Coconut...
                </>
              ) : (
                <>
                  <ScanSearch className="w-4 h-4" />
                  Analyse Coconut
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Right Column: B. Document Upload + D. Results Section */}
        <div className="lg:col-span-5 space-y-5">
          {/* B. Document Upload (PDF) */}
          <div className="bg-white border border-[#E2DFD7] rounded-md p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-semibold text-[#1A1D1B] flex items-center gap-2">
                  <FileText className="w-4 h-4 text-[#1B4D3E]" />
                  Supporting Document Upload
                </h2>
                <p className="text-xs text-[#5B625D] mt-0.5">
                  Attach a PDF document for future research and evidence analysis.
                </p>
              </div>
              {pdfFile && (
                <div className="flex items-center gap-1.5">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => pdfInputRef.current?.click()}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Replace
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={handleRemovePdf}
                    aria-label="Remove uploaded PDF"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </Button>
                </div>
              )}
            </div>

            <input
              ref={pdfInputRef}
              type="file"
              accept=".pdf,application/pdf"
              className="hidden"
              aria-label="Browse supporting PDF document"
              onChange={(e) => handleSelectPdf(e.target.files?.[0])}
            />

            {!pdfFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setPdfDragActive(true);
                }}
                onDragLeave={() => setPdfDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setPdfDragActive(false);
                  handleSelectPdf(e.dataTransfer.files?.[0]);
                }}
                onClick={() => pdfInputRef.current?.click()}
                className={`border border-dashed rounded-md px-4 py-5 text-center cursor-pointer transition-colors ${
                  pdfDragActive
                    ? 'border-[#1B4D3E] bg-[#EAF2EE]/55'
                    : 'border-[#C9C4B8] bg-[#FAF9F6] hover:border-[#1B4D3E]'
                }`}
              >
                <FileText className="w-5 h-5 text-[#5B625D] mx-auto mb-1.5" />
                <div className="text-xs font-medium text-[#1A1D1B]">
                  Drop a PDF document here or click to browse
                </div>
                <div className="text-[11px] text-[#7C837E] mt-0.5">
                  Accepts .pdf files only
                </div>
              </div>
            ) : (
              <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7] flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-[#1B4D3E] shrink-0" />
                  <span className="font-medium text-[#1A1D1B] truncate">{pdfFile.name}</span>
                </div>
                <span className="font-mono text-[11px] text-[#5B625D] shrink-0">
                  {formatSize(pdfFile.size)}
                </span>
              </div>
            )}

            {pdfError && (
              <div className="p-2.5 rounded bg-[#FDF0EF] border border-[#ECC7C5] text-xs text-[#9E2A2B] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{pdfError}</span>
              </div>
            )}

            <div className="text-[11px] text-[#5B625D] flex items-start gap-1.5 bg-[#FAF9F6] border border-[#E2DFD7] rounded p-2.5">
              <Info className="w-3.5 h-3.5 text-[#1B4D3E] shrink-0 mt-0.5" />
              <span>
                PDF documents are staged separately for future research and evidence workflows and are not connected to the image classifier.
              </span>
            </div>
          </div>

          {/* D. Results Section */}
          <div className="bg-white border border-[#E2DFD7] rounded-md p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[14px] font-semibold text-[#1A1D1B]">Analysis Results</h2>
              <span className="font-mono text-[11px] text-[#5B625D]">
                {systemStatus.modelName}
              </span>
            </div>

            {analysing ? (
              <div className="border border-[#E2DFD7] rounded-md bg-[#FAF9F6] p-6 text-center space-y-2">
                <Loader2 className="w-5 h-5 animate-spin text-[#1B4D3E] mx-auto" />
                <div className="text-xs font-medium text-[#1A1D1B]">
                  Checking coconut inference service...
                </div>
              </div>
            ) : !inferenceResponse ? (
              <div className="border border-dashed border-[#D5D1C7] rounded-md bg-[#FAF9F6] p-5 text-xs text-[#5B625D] space-y-2">
                <div className="font-medium text-[#1A1D1B]">No analysis executed yet</div>
                <p className="leading-relaxed">
                  Upload a coconut photograph and click <strong>Analyse Coconut</strong>. Results will display classification (<code className="font-mono">HEALTHY</code> / <code className="font-mono">DISEASED</code> / <code className="font-mono">UNCERTAIN</code>), Class ID (<code className="font-mono">0</code> / <code className="font-mono">1</code>), confidence score, model name, and model version once the model is trained and connected.
                </p>
              </div>
            ) : inferenceResponse.status === 'MODEL_UNAVAILABLE' ? (
              <div className="border border-[#EAD6A4] rounded-md bg-[#FDF9EE] p-4 space-y-2 text-xs text-[#6B5010]">
                <div className="flex items-start gap-2 font-semibold text-[13px]">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#8A5A00]" />
                  <span>{inferenceResponse.message}</span>
                </div>
                <p className="leading-relaxed pl-6">{inferenceResponse.details}</p>
                <div className="pl-6 pt-1 text-[11px] font-mono text-[#785A12]">
                  Target model: {systemStatus.modelName} · Classes: 0=HEALTHY, 1=DISEASED
                </div>
              </div>
            ) : inferenceResponse.status === 'ERROR' ? (
              <div className="border border-[#ECC7C5] rounded-md bg-[#FDF0EF] p-4 text-xs text-[#9E2A2B] flex items-start gap-2">
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{inferenceResponse.message}</span>
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between gap-2 p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                  <div>
                    <div className="text-[11px] text-[#5B625D]">Classification</div>
                    <div className="mt-1 flex items-center gap-2 flex-wrap">
                      {renderClassificationBadge(inferenceResponse.prediction.classification)}
                      {inferenceResponse.prediction.status && (
                        <Badge tone="amber">{inferenceResponse.prediction.status}</Badge>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-[#5B625D]">Class ID</div>
                    <div className="text-base font-mono font-semibold text-[#1A1D1B] mt-0.5">
                      {inferenceResponse.prediction.class_id ?? '—'}
                    </div>
                  </div>
                </div>

                {inferenceResponse.prediction.classification === 'UNCERTAIN' && (
                  <div className="p-2.5 rounded bg-[#FDF9EE] border border-[#EAD6A4] text-[#6B5010] text-[11.5px]">
                    Prediction confidence ({Math.round(inferenceResponse.prediction.confidence * 100)}%) is below the{' '}
                    <span className="font-mono">{Math.round((inferenceResponse.prediction.uncertainty_threshold ?? 0.65) * 100)}%</span>{' '}
                    threshold; the classifier refused to force a HEALTHY or DISEASED label.
                  </div>
                )}

                <div className="p-3 rounded bg-[#FAF9F6] border border-[#E2DFD7] space-y-1.5">
                  <ProgressBar
                    value={Math.round(inferenceResponse.prediction.confidence * 100)}
                    label="Confidence Score"
                    showValue
                  />
                  {inferenceResponse.prediction.confidence_note && (
                    <p className="text-[11px] text-[#5B625D]">
                      {inferenceResponse.prediction.confidence_note}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                    <div className="text-[11px] text-[#5B625D]">Model Name</div>
                    <div className="font-medium text-[#1A1D1B] mt-0.5">
                      {inferenceResponse.prediction.model_name}
                    </div>
                  </div>
                  <div className="p-2.5 rounded bg-[#FAF9F6] border border-[#E2DFD7]">
                    <div className="text-[11px] text-[#5B625D]">Model Version</div>
                    <div className="font-mono font-medium text-[#1A1D1B] mt-0.5">
                      v{inferenceResponse.prediction.model_version}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
