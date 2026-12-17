export type CoconutHealthClass = 'HEALTHY' | 'DISEASED' | 'UNCERTAIN';

export type InferenceConnectionState =
  | 'connected'
  | 'warming_up'
  | 'unconfigured'
  | 'unreachable'
  | 'untrained';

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
  connectionState: InferenceConnectionState;
  modelTrained: boolean;
  experimentalStatus: boolean;
  activeVersion: string | null;
  inferenceEndpointConfigured: string | null;
  blockingReason: string;
  datasetSummaryText?: string;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ALLOWED_IMAGE_EXTS = /\.(jpe?g|png|webp)$/i;
const LOCAL_DEV_FALLBACK_URL = 'http://127.0.0.1:3001';

function resolveConfiguredInferenceUrl(): string | null {
  const envUrl = import.meta.env.VITE_COCONUT_API_URL?.trim().replace(/\/+$/, '');
  if (envUrl) {
    return envUrl;
  }
  if (typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname)) {
    return LOCAL_DEV_FALLBACK_URL;
  }
  return null;
}

/**
 * Frontend service contract for the isolated `coconut-ai` classifier
 * (TensorFlow.js + MobileNetV2 + Node.js WASM backend).
 *
 * Uses VITE_COCONUT_API_URL in production (Vercel) and falls back to
 * http://127.0.0.1:3001 only during local development. Never fabricates predictions.
 */
export class CoconutHealthInferenceService {
  private endpointUrl: string | null = resolveConfiguredInferenceUrl();
  private cachedLiveStatus: Partial<CoconutAISystemStatus> | null = null;

  getSystemStatus(): CoconutAISystemStatus {
    const endpoint = this.endpointUrl;
    const defaultState: InferenceConnectionState = endpoint ? 'unreachable' : 'unconfigured';
    const defaultReason = endpoint
      ? `Coconut AI inference server at ${endpoint} has not been verified reachable yet.`
      : 'Production inference API URL is not configured (VITE_COCONUT_API_URL is unset).';

    return {
      modelName:
        this.cachedLiveStatus?.modelName ||
        'coconut-binary-classifier (MobileNetV2 Transfer Learning)',
      architecture:
        'Pretrained MobileNetV2 (224×224×3, 1280-D embeddings) + Softmax Head (0=HEALTHY, 1=DISEASED)',
      runtimeStack: 'JavaScript · Node.js · TensorFlow.js · WASM Backend (coconut-ai)',
      connectionState: this.cachedLiveStatus?.connectionState || defaultState,
      modelTrained: Boolean(this.cachedLiveStatus?.modelTrained),
      experimentalStatus: this.cachedLiveStatus?.experimentalStatus ?? true,
      activeVersion: this.cachedLiveStatus?.activeVersion ?? null,
      inferenceEndpointConfigured: endpoint,
      blockingReason: this.cachedLiveStatus?.blockingReason ?? defaultReason,
      datasetSummaryText: this.cachedLiveStatus?.datasetSummaryText,
    };
  }

  async checkLiveStatus(): Promise<CoconutAISystemStatus> {
    if (!this.endpointUrl) {
      this.cachedLiveStatus = {
        connectionState: 'unconfigured',
        modelTrained: false,
        activeVersion: null,
        blockingReason:
          'VITE_COCONUT_API_URL is not configured in this deployment. Configure it in Vercel environment settings to connect to the coconut-ai server.',
      };
      return this.getSystemStatus();
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(`${this.endpointUrl}/api/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      if (!res.ok) {
        this.cachedLiveStatus = {
          connectionState: 'unreachable',
          modelTrained: false,
          blockingReason: `Inference server at ${this.endpointUrl} returned HTTP ${res.status}.`,
        };
        return this.getSystemStatus();
      }

      const data = (await res.json()) as {
        modelLoaded?: boolean;
        warmingUp?: boolean;
        warmupError?: string | null;
        status?: string;
        modelName?: string;
        modelVersion?: string;
        message?: string;
        datasetCounts?: Array<{ label: string; count: number }>;
      };

      const countsText = Array.isArray(data.datasetCounts)
        ? data.datasetCounts.map((c) => `${c.label}: ${c.count}`).join(', ')
        : '';

      if (data.modelLoaded) {
        this.cachedLiveStatus = {
          connectionState: 'connected',
          modelTrained: true,
          experimentalStatus: data.status === 'EXPERIMENTAL',
          modelName: data.modelName || 'coconut-binary-classifier',
          activeVersion: data.modelVersion || '1.1',
          datasetSummaryText: countsText,
          blockingReason: '',
        };
      } else if (data.warmingUp) {
        this.cachedLiveStatus = {
          connectionState: 'warming_up',
          modelTrained: false,
          experimentalStatus: true,
          modelName: data.modelName || 'coconut-binary-classifier',
          activeVersion: data.modelVersion || null,
          datasetSummaryText: countsText,
          blockingReason: `Inference server at ${this.endpointUrl} is online and warming up TensorFlow.js MobileNetV2 weights...`,
        };
      } else {
        this.cachedLiveStatus = {
          connectionState: 'untrained',
          modelTrained: false,
          blockingReason:
            data.warmupError ||
            data.message ||
            'AI model files were not found on the inference server.',
        };
      }
    } catch {
      this.cachedLiveStatus = {
        connectionState: 'unreachable',
        modelTrained: false,
        activeVersion: null,
        blockingReason: `Unable to reach coconut-ai inference service at ${this.endpointUrl}. Verify the server is running and CORS allows this origin.`,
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

    if (!this.endpointUrl) {
      return {
        status: 'MODEL_UNAVAILABLE',
        message: 'Inference API URL is not configured for this deployment.',
        details:
          'Set the VITE_COCONUT_API_URL environment variable in Vercel to your deployed coconut-ai service URL and redeploy. No predictions have been fabricated.',
      };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 60000);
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
            'AI model weights are missing on the inference server.',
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
      this.cachedLiveStatus = {
        ...this.cachedLiveStatus,
        connectionState: 'connected',
        modelTrained: true,
        activeVersion: pred.model_version,
        modelName: pred.model_name || 'coconut-binary-classifier',
        blockingReason: '',
      };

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
        message: 'AI inference service is currently unreachable.',
        details: `Unable to reach ${this.endpointUrl}/api/predict. If using Render free tier, wait ~30 seconds for cold-start wake-up and retry, or verify VITE_COCONUT_API_URL and CORS settings. No predictions have been fabricated.`,
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

export const coconutHealthInferenceService = new CoconutHealthInferenceService();
