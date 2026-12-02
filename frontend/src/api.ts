import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system';
import type { ImagePickerAsset } from 'expo-image-picker';
import { nativeMultipartUpload, NativeUploadError } from './nativeMultipartUpload';

export const DEFAULT_API_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000').trim().replace(/\/+$/, '');
let customApiUrl = '';

function readInitialApiOverride(): string {
  try {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      return (localStorage.getItem('agrisense:api_url') || '').trim().replace(/\/+$/, '');
    }
    const Paths = (FileSystem as unknown as { Paths?: { document?: unknown } }).Paths;
    if (Platform.OS !== 'web' && Paths?.document && FileSystem.File) {
      const f = new FileSystem.File(Paths.document as string, 'agrisense-api-url.txt');
      if (f.exists && typeof (f as unknown as { textSync?: () => string }).textSync === 'function') {
        return (f as unknown as { textSync: () => string }).textSync().trim().replace(/\/+$/, '');
      }
    }
  } catch {
    // Ignore storage lookup errors when running in restricted tests.
  }
  return '';
}

customApiUrl = readInitialApiOverride();
export let API_URL = customApiUrl || DEFAULT_API_URL;
export function getApiUrl(): string {
  return customApiUrl || DEFAULT_API_URL;
}
export function setCustomApiUrl(nextUrl: string): string {
  const cleaned = nextUrl.trim().replace(/\/+$/, '');
  if (cleaned) {
    let parsed: URL;
    try { parsed = new URL(cleaned); } catch { throw new Error('Enter a valid http:// or https:// backend URL.'); }
    if (!['http:', 'https:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.search || parsed.hash) {
      throw new Error('Server URL must start with http:// or https:// without credentials or query parameters.');
    }
  }
  customApiUrl = cleaned;
  API_URL = getApiUrl();
  try {
    if (Platform.OS === 'web' && typeof localStorage !== 'undefined') {
      if (cleaned) localStorage.setItem('agrisense:api_url', cleaned);
      else localStorage.removeItem('agrisense:api_url');
    }
    const Paths = (FileSystem as unknown as { Paths?: { document?: unknown } }).Paths;
    if (Platform.OS !== 'web' && Paths?.document && FileSystem.File) {
      const f = new FileSystem.File(Paths.document as string, 'agrisense-api-url.txt');
      if (cleaned) {
        if (typeof (f as unknown as { write?: (v: string) => void }).write === 'function') {
          (f as unknown as { write: (v: string) => void }).write(cleaned);
        }
      } else if (f.exists && typeof (f as unknown as { delete?: () => void }).delete === 'function') {
        (f as unknown as { delete: () => void }).delete();
      }
    }
  } catch {
    // Ignore persistence errors; in-memory override remains active.
  }
  return API_URL;
}
export class ApiError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

function checkApiUrl() {
  const target = getApiUrl();
  let url: URL;
  try { url = new URL(target); } catch { throw new ApiError('api_configuration', 'Invalid EXPO_PUBLIC_API_URL. Use http://YOUR_LAPTOP_LAN_IP:8000 and restart Expo with --clear.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new ApiError('api_configuration', 'EXPO_PUBLIC_API_URL must be an HTTP(S) backend URL without credentials, query or fragment. Restart Expo with --clear after changing it.');
  }
  if (Platform.OS !== 'web' && /^(localhost\.?|127\..*|0\.0\.0\.0|\[::1\]|\[::\])$/i.test(url.hostname)) {
    throw new ApiError('api_configuration', 'Backend configuration error: localhost points to this phone. Open More -> Settings to set your server URL (or set EXPO_PUBLIC_API_URL).');
  }
}
export type Plant = { id: string; name: string; created_at: string; crop_name: string | null };
export type SoilCondition = 'Dry' | 'Normal' | 'Wet';
export type DiagnosisDetails = {
  plant_common_name: string;
  plant_scientific_name: string | null;
  plant_part: 'leaf' | 'fruit' | 'stem' | 'whole_plant' | 'other';
  condition_name: string;
  is_healthy: boolean;
  causal_agent: string | null;
  summary: string;
  symptoms: string[];
  treatment_steps: string[];
  prevention_steps: string[];
  analysis_engine: string;
};
export type Observation = {
  id: string; plant_id: string; image_path: string; created_at: string;
  prediction_score: number | null; disease: string | null; severity: number | null; confidence: number | null; predictor: string | null; is_mock: boolean;
  analysis_status: 'not_requested' | 'completed' | 'legacy_unknown';
  observed_at: string | null; observed_timezone?: string | null; tracking_ref: string | null; notes: string | null;
  request_id: string | null; duplicate_of: string | null; checkpoint_id: string | null;
  severity_source: string | null; severity_method: string | null; severity_version: string | null; severity_scale: string | null;
  temperature: number | null; humidity: number | null; soil_type: string | null; soil_condition: SoilCondition | null;
  diagnosis?: DiagnosisDetails | null;
};
export type ValidationResult = { is_valid: boolean; reason: string; message: string };
export type SuitabilityState = { status: 'not_checked' | 'checking' | 'accepted' | 'rejected' | 'inconclusive' | 'unavailable'; message: string };
export class PlantSuitabilityError extends Error {
  constructor(public code: string, message: string) { super(message); }
}
export type Prediction = { prediction_score: number | null; disease: string; severity: number | null; confidence: number; predictor: string; is_mock: boolean };
export type Progression = {
  status: 'unavailable' | 'insufficient_data' | 'improving' | 'stable' | 'worsening';
  reason: string | null; message: string; delta: number | null; tracking_ref: string | null;
  previous_id: string | null; latest_id: string | null;
  previous_observed_at: string | null; latest_observed_at: string | null;
  policy_version: string | null; measurement: Record<string, string> | null;
  abs_change?: number | null;
  previous_severity?: number | null;
  latest_severity?: number | null;
  timeline?: Array<{
    id: string;
    observed_at: string | null;
    severity: number | null;
    disease: string | null;
    tracking_ref: string | null;
    is_mock: boolean;
  }>;
};
export type Health = { status: string; prediction_mode: string; is_mock: boolean;
  supported_crops?: string[]; supported_fruits?: string[]; apple_analysis?: boolean; multi_crop_analysis?: boolean; fruit_analysis?: boolean;
  open_world_analysis?: boolean; vision_ai_configured?: boolean; vision_provider?: string | null; vision_model?: string | null; vision_key_hint?: string | null;
  capabilities: { record_only: boolean; tomato_analysis: boolean; technical_image_validation: boolean; plant_content_screening: boolean; severity_measurement: boolean; health_progression: boolean };
  analysis_message: string };
export type RecordDetails = { request_id: string; observed_at: string | null; observed_timezone?: string | null; tracking_ref: string | null; notes: string | null };
export type QuickScanResult = { plant: Plant; observation: Observation; detected_crop: string; created_plant: boolean };
export class ImageValidationError extends Error {
  constructor(public validation: ValidationResult) { super(validation.message); }
}
export type Environment = Pick<Observation, 'temperature' | 'humidity' | 'soil_type' | 'soil_condition'>;

async function request<T>(path: string, options?: RequestInit & { timeoutMs?: number }): Promise<T> {
  checkApiUrl();
  const route = path.split('?')[0].replace(/\/plants\/[^/]+/, '/plants/:id');
  const diagnostic = (state: string, status?: number, reference?: string) => {
    if (__DEV__) console.info('[AgriSense request]', { route, state, status, reference });
  };
  const { timeoutMs = 30000, ...fetchOptions } = options || {};
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    diagnostic('started');
    const targetBase = getApiUrl();
    const response = Platform.OS !== 'web' && fetchOptions?.body instanceof FormData
      ? await nativeMultipartUpload(`${targetBase}${path}`, fetchOptions.body, controller.signal)
      : await fetch(`${targetBase}${path}`, { ...fetchOptions, signal: controller.signal });
    const reference = response.headers?.get('x-agrisense-request-id') || undefined;
    diagnostic('response', response.status, reference);
    if (Platform.OS === 'web' && 'redirected' in response && response.redirected) {
      throw new ApiError('demo_access_denied', 'Sign-in may have expired. Reload the page to sign in again. Check history before retrying a save.');
    }
    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new ApiError('demo_access_denied', 'Demo access denied or sign-in expired. Reload the page to sign in with an invited account. Check history before retrying a save.');
      }
      const body = await response.json().catch(() => ({}));
      if (body.detail?.is_valid === false) throw new ImageValidationError(body.detail);
      if (['non_plant_image', 'plant_content_uncertain', 'plant_screening_unavailable'].includes(body.detail?.code)) {
        throw new PlantSuitabilityError(body.detail.code, body.detail.message);
      }
      const detail = typeof body.detail === 'string' ? body.detail : Array.isArray(body.detail)
        ? body.detail.map((item: { loc?: string[]; msg?: string }) => `${item.loc?.at(-1) || 'Input'}: ${item.msg || 'invalid value'}`).join('; ')
        : body.detail?.message;
      throw new ApiError(body.detail?.code || 'http_error',
        `${detail || (response.status === 413 ? 'Upload exceeds the server size limit. Choose a smaller photo.' : response.status >= 500 ? 'Backend failed to complete the request. Check its logs and retry.' : 'Request rejected. Check the selected photo and form fields.')} (HTTP ${response.status}, ${path})`);
    }
    try { return await response.json() as T; }
    catch (error) {
      if (error instanceof Error && error.name === 'AbortError') throw error;
      throw new ApiError('invalid_response', `Backend returned an invalid response for ${path}. Check the API address and backend logs. If saving, check history before retrying.`);
    }
  } catch (error) {
    if (error instanceof NativeUploadError) throw new ApiError('upload_failed', error.message);
    diagnostic(error instanceof ApiError || error instanceof PlantSuitabilityError ? error.code : error instanceof ImageValidationError ? 'image_validation_failed' : error instanceof Error && error.name === 'AbortError' ? 'timeout' : 'request_failed');
    const saving = options?.method === 'POST' && (path === '/plants' || path === '/quick-scan' || /\/plants\/[^/]+\/(records|observations)$/.test(path));
    const recovery = saving ? ' Refresh history before retrying; the save may have completed. Retry the same submission.' : ' Refresh connection status and retry.';
    if (error instanceof Error && error.name === 'AbortError') throw new ApiError('request_timeout', `Request timed out after 30 seconds (${path}).${recovery}`);
    if (error instanceof TypeError && Platform.OS === 'web' && getApiUrl().startsWith('https://')) {
      throw new ApiError('backend_unreachable', `Cannot reach the demo API, or sign-in has expired. Reload the page to sign in again. If it still fails, contact the demo operator.${recovery}`);
    }
    if (error instanceof TypeError) {
      const currentApiUrl = getApiUrl();
      throw new ApiError(options?.body instanceof FormData ? 'upload_failed' : 'backend_unreachable',
        `${options?.body instanceof FormData ? 'Photo upload failed; backend receipt is unknown. ' : ''}Cannot reach ${currentApiUrl} (${path}). Open ${currentApiUrl}/health on the phone. Check for a changed laptop IP, same Wi-Fi, backend --host 0.0.0.0, firewall and EXPO_PUBLIC_API_URL; restart Expo with --clear after changing it.${recovery}`);
    }
    throw error;
  } finally { clearTimeout(timeout); }
}

export async function imageBlob(image: ImagePickerAsset): Promise<Blob> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(image.uri, { signal: controller.signal });
    if (response.ok === false) throw new Error('The selected photo could not be read. Select it again.');
    return await response.blob();
  } catch {
    throw new Error('The selected photo is unavailable or took too long to read. Select it again.');
  } finally { clearTimeout(timeout); }
}

async function imageForm(image: ImagePickerAsset): Promise<FormData> {
  checkApiUrl();
  const form = new FormData();
  if (Platform.OS === 'web') {
    const blob = await imageBlob(image);
    form.append('image', blob, image.fileName || 'leaf.jpg');
  } else {
    // Check the actual cached file on every attempt: picker metadata can outlive it.
    if (!/^(file|content):\/\//.test(image.uri)) throw new ApiError('photo_unavailable', 'The native photo URI is unavailable. Retake the photo or choose it again from Gallery.');
    let file: InstanceType<typeof FileSystem.File>;
    try {
      file = new FileSystem.File(image.uri);
      if (!file.exists || file.size === 0) throw new Error('missing');
    } catch { throw new ApiError('photo_unavailable', 'The photo file is missing, empty or unreadable. Retake it or choose it again from Gallery. If a save was pending, check history first.'); }
    if (file.size > 10 * 1024 * 1024) throw new ApiError('upload_too_large', 'The photo is larger than 10 MB. Choose a smaller photo.');
    const extension = (image.fileName || image.uri.split('?')[0]).split('.').pop()?.toLowerCase();
    const types: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', heif: 'image/heif' };
    const type = image.mimeType || file.type || types[extension || ''] || 'application/octet-stream';
    const suffix = Object.keys(types).find(key => types[key] === type) || 'bin';
    // React Native's FormData supports URI-backed files; browser typings do not.
    form.append('image', { uri: image.uri, name: image.fileName || `leaf.${suffix}`, type } as unknown as Blob);
  }
  return form;
}

export const api = {
  health: () => request<Health>('/health'),
  setVisionConfig: (apiKey: string, model?: string) => request<{ configured: boolean; provider: string | null; model: string; key_hint: string | null }>('/vision-config', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ api_key: apiKey, model }),
  }),
  plants: () => request<Plant[]>('/plants'),
  addPlant: (name: string, cropName: string | null = null, requestId?: string) => request<Plant>('/plants', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, crop_name: cropName, request_id: requestId }),
  }),
  updatePlantCrop: (id: string, cropName: string | null) => request<Plant>(`/plants/${id}`, {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ crop_name: cropName }),
  }),
  deletePlant: (id: string) => request<{ deleted: true; plant_id: string; name: string }>(`/plants/${id}`, { method: 'DELETE' }),
  observations: (id: string) => request<Observation[]>(`/plants/${id}/observations`),
  deleteObservation: (plantId: string, observationId: string) => request<{ deleted: true; plant_id: string; observation_id: string }>(`/plants/${plantId}/observations/${observationId}`, { method: 'DELETE' }),
  progression: (id: string, trackingRef = '') => request<Progression>(`/plants/${id}/progression${trackingRef.trim() ? `?tracking_ref=${encodeURIComponent(trackingRef.trim())}` : ''}`),
  async record(id: string, image: ImagePickerAsset, environment: Environment, details: RecordDetails) {
    const form = await imageForm(image);
    for (const [key, value] of Object.entries({ ...environment, ...details })) {
      if (value !== null) form.append(key, String(value));
    }
    return request<Observation>(`/plants/${id}/records`, { method: 'POST', body: form });
  },
  async validateImage(image: ImagePickerAsset) {
    return request<ValidationResult>('/validate-image', { method: 'POST', body: await imageForm(image) });
  },
  async checkSuitability(image: ImagePickerAsset) {
    return request<{ outcome: 'plant'; message: string }>('/check-plant-suitability', { method: 'POST', body: await imageForm(image) });
  },
  async predict(image: ImagePickerAsset) {
    return request<Prediction>('/predict', { method: 'POST', body: await imageForm(image) });
  },
  async scan(id: string, image: ImagePickerAsset, environment: Environment, details: RecordDetails) {
    const form = await imageForm(image);
    for (const [key, value] of Object.entries({ ...environment, ...details })) {
      if (value !== null) form.append(key, String(value));
    }
    return request<Observation>(`/plants/${id}/observations`, { method: 'POST', body: form });
  },
  async quickScan(image: ImagePickerAsset, details: Pick<RecordDetails, 'request_id' | 'observed_at' | 'observed_timezone' | 'notes'> & { crop?: string | null; scan_type?: 'auto' | 'leaf' | 'fruit' }) {
    const form = await imageForm(image);
    for (const [key, value] of Object.entries(details)) {
      if (value !== null && value !== undefined && value !== '') form.append(key, String(value));
    }
    return request<QuickScanResult>('/quick-scan', { method: 'POST', body: form, timeoutMs: 45000 });
  },
};
