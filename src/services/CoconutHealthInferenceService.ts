export type CoconutHealthClass = 'HEALTHY' | 'DISEASED' | 'UNCERTAIN';

export interface CoconutHealthPrediction {
  class_id: number | null;
  prediction?: CoconutHealthClass;
  classification: CoconutHealthClass;
  confidence: number;
  status?: 'EXPERIMENTAL' | string;
  model_name: string;
  model_version: string;
  probabilities?: Record<string, number>;
  uncertainty_threshold?: number;
  confidence_note?: string;
}

export type InferenceResponse =
  | {
      status: 'SUCCESS';
      prediction: CoconutHealthPrediction;
    }
  | {
      status: 'MODEL_UNAVAILABLE';
      message: string;
      details: string;
    }
  | {
      status: 'ERROR';
      message: string;
    };

export interface CoconutAISystemStatus {
  modelName: string;
  architecture: string;
  runtimeStack: string;
  modelTrained: boolean;
  experimentalStatus: boolean;
  activeVersion: string | null;
  inferenceEndpointConfigured: string | null;
  blockingReason: string;
  datasetSummaryText?: string;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_IMAGE_EXTS = /\.(jpe?g|png|webp)$/i;
const DEFAULT_INFERENCE_BASE_URL = 'http://127.0.0.1:3001';

/**
 * Frontend service contract for the isolated `coconut-ai` classifier
 * (TensorFlow.js + MobileNetV2 + Node.js WASM backend).
 *
 * Connects to the local `coconut-ai` inference server when running and never
 * fabricates predictions or sample classification results if offline/untrained.
 */
export class CoconutHealthInferenceService {
  private endpointUrl: string = DEFAULT_INFERENCE_BASE_URL;
  private cachedLiveStatus: Partial<CoconutAISystemStatus> | null = null;

  getSystemStatus(): CoconutAISystemStatus {
    return {
      modelName: this.cachedLiveStatus?.modelName || 'coconut-binary-classifier (MobileNetV2 Transfer Learning)',
      architecture: 'Pretrained MobileNetV2 (224×224×3, 1280-D embeddings) + Softmax Head (0=HEALTHY, 1=DISEASED)',
      runtimeStack: 'JavaScript · Node.js · TensorFlow.js · WASM Backend (coconut-ai)',
      modelTrained: Boolean(this.cachedLiveStatus?.modelTrained),
      experimentalStatus: this.cachedLiveStatus?.experimentalStatus ?? true,
      activeVersion: this.cachedLiveStatus?.activeVersion ?? null,
      inferenceEndpointConfigured: this.endpointUrl,
      blockingReason:
        this.cachedLiveStatus?.blockingReason ||
        'Local coconut-ai inference service is not currently reachable on http://127.0.0.1:3001. Start it with `npm run serve` inside coconut-ai.',
      datasetSummaryText: this.cachedLiveStatus?.datasetSummaryText,
    };
  }

  async checkLiveStatus(): Promise<CoconutAISystemStatus> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    try {
      const res = await fetch(`${this.endpointUrl}/api/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      if (!res.ok) {
        this.cachedLiveStatus = {
          modelTrained: false,
          blockingReason: `Inference service returned HTTP ${res.status}.`,
        };
        return this.getSystemStatus();
      }
      const data = (await res.json()) as {
        modelLoaded?: boolean;
        status?: string;
        modelName?: string;
        modelVersion?: string;
        message?: string;
        datasetCounts?: Array<{ label: string; count: number }>;
      };

      if (data.modelLoaded) {
        const countsText = Array.isArray(data.datasetCounts)
          ? data.datasetCounts.map((c) => `${c.label}: ${c.count}`).join(', ')
          : '';
        this.cachedLiveStatus = {
          modelTrained: true,
          experimentalStatus: data.status === 'EXPERIMENTAL',
          modelName: data.modelName || 'coconut-binary-classifier',
          activeVersion: data.modelVersion || '1.0',
          datasetSummaryText: countsText,
          blockingReason: '',
        };
      } else {
        this.cachedLiveStatus = {
          modelTrained: false,
          blockingReason:
            data.message || 'AI model not yet trained. Please complete model training before analysing images.',
        };
      }
    } catch {
      this.cachedLiveStatus = {
        modelTrained: false,
        activeVersion: null,
        blockingReason:
          'Local coconut-ai TensorFlow.js inference service (http://127.0.0.1:3001) is not running or unreachable.',
      };
    } finally {
      clearTimeout(timer);
    }

    return this.getSystemStatus();
  }

  validateImageFile(file: File): { valid: boolean; error?: string } {
    if (!file) {
      return { valid: false, error: 'Please upload a coconut photograph before running analysis.' };
    }
    const typeOk = file.type ? ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase()) : false;
    const extOk = ALLOWED_IMAGE_EXTS.test(file.name);
    if (!typeOk && !extOk) {
      return {
        valid: false,
        error: `Unsupported file "${file.name}". Please upload a JPG, JPEG, PNG, or WEBP image.`,
      };
    }
    if (file.size === 0) {
      return { valid: false, error: 'The selected image file is empty.' };
    }
    return { valid: true };
  }

  async analyseCoconutImage(file: File): Promise<InferenceResponse> {
    const check = this.validateImageFile(file);
    if (!check.valid) {
      return {
        status: 'ERROR',
        message: check.error || 'Invalid image file.',
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const res = await fetch(`${this.endpointUrl}/api/predict`, {
        method: 'POST',
        headers: {
          'Content-Type': file.type || 'application/octet-stream',
        },
        body: arrayBuffer,
        signal: controller.signal,
      });

      const payload = (await res.json()) as {
        status?: string;
        message?: string;
        prediction?: CoconutHealthPrediction;
      };

      if (res.status === 503 || payload.status === 'MODEL_UNAVAILABLE') {
        return {
          status: 'MODEL_UNAVAILABLE',
          message:
            payload.message ||
            'AI model not yet trained. Please complete model training before analysing images.',
          details: this.getSystemStatus().blockingReason,
        };
      }

      if (!res.ok || payload.status === 'ERROR' || !payload.prediction) {
        return {
          status: 'ERROR',
          message: payload.message || `Inference service returned HTTP ${res.status}.`,
        };
      }

      const pred = payload.prediction;
      return {
        status: 'SUCCESS',
        prediction: {
          ...pred,
          classification: (pred.classification || pred.prediction || 'UNCERTAIN') as CoconutHealthClass,
          model_name: pred.model_name || 'coconut-binary-classifier',
        },
      };
    } catch {
      return {
        status: 'MODEL_UNAVAILABLE',
        message: 'AI inference service is unavailable. Ensure `coconut-ai` inference server is running before analysing images.',
        details:
          'Unable to connect to http://127.0.0.1:3001/api/predict. No predictions have been fabricated.',
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export const coconutHealthInferenceService = new CoconutHealthInferenceService();
