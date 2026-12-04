import type { Health, Observation, Plant, Progression } from './api';

export function formatDiseaseLabel(disease: string | null): string {
  if (!disease) return 'Disease not assessed';
  if (disease.startsWith('fresh_') || disease.startsWith('rotten_')) {
    const [status, fruit] = disease.split('_', 2);
    const fruitTitle = fruit.charAt(0).toUpperCase() + fruit.slice(1);
    return status === 'fresh' ? `${fruitTitle} Fruit — Fresh / Healthy` : `${fruitTitle} Fruit — Rotten / Spoiled`;
  }
  if (!disease.includes('___')) {
    const cleaned = disease.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    return cleaned ? cleaned.charAt(0).toUpperCase() + cleaned.slice(1) : 'Disease not assessed';
  }
  const [rawCrop, rawCondition] = disease.split('___');
  const crop = rawCrop.replace(/,\s*/g, ' ').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const condition = rawCondition.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const title = (text: string) => text.replace(/\b[a-z]/g, ch => ch.toUpperCase());
  return `${title(crop)} — ${title(condition)}`;
}

export function homeHealthSummary(records: ReadonlyArray<Pick<Observation, 'severity'>> | undefined) {
  if (!records || records.length < 2) return 'Insufficient data';
  if (records.every(record => record.severity === null)) {
    return 'Progression unavailable because severity was not measured.';
  }
  // Stored values (including zero and synthetic values) do not establish comparability.
  return 'Stored severity values are available. Open the health dashboard for comparison availability.';
}

export function recordLabels(record: Pick<Observation, 'disease' | 'severity' | 'confidence' | 'is_mock' | 'analysis_status'>) {
  const unanalysed = record.analysis_status === 'not_requested';
  return {
    disease: unanalysed || record.disease === null ? 'Disease not assessed' : formatDiseaseLabel(record.disease),
    severity: unanalysed ? 'Severity not measured' : record.severity === null ? 'Severity unavailable' : `${record.severity}% ${record.is_mock ? 'synthetic demo severity' : 'measured severity (experimental)'}`,
    confidence: unanalysed || record.confidence === null ? 'Confidence unavailable' : `${Number(record.confidence.toFixed(1))}% ${record.is_mock ? 'synthetic confidence' : 'prediction score (uncalibrated)'}`,
    notice: record.is_mock ? 'DEVELOPMENT MOCK • Historical demo values, not a diagnosis.'
      : unanalysed ? 'Recorded without analysis. No disease or severity conclusion.'
      : record.analysis_status === 'legacy_unknown' ? 'Historical analysis • measurement provenance may be unavailable.'
      : 'Experimental AI prediction — not a validated diagnosis. This is not a whole-plant health assessment. Plant screening does not establish tomato identity or diagnostic accuracy; screening provenance is unavailable for historical records. Scores are uncalibrated and do not represent verified correctness. Even a high score or healthy label may be wrong. If symptoms disagree, seek local diagnostic advice.',
  };
}

export function progressionLabel(value: Progression) {
  if (value.status === 'insufficient_data') return 'Insufficient data';
  if (value.status === 'unavailable' || value.delta === null || !Number.isFinite(value.delta) || !value.policy_version || !value.measurement) return 'Progression unavailable';
  return value.status === 'improving' ? 'Improving' : value.status === 'worsening' ? 'Worsening' : value.status === 'stable' ? 'Stable' : 'Progression unavailable';
}

export function observationTime(value: string): string | null {
  if (!value.trim()) return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(value.trim())) {
    throw new Error('Use an ISO observation time with timezone, for example YYYY-MM-DDTHH:mm:ss+05:30, or leave it blank.');
  }
  const [year, month, day] = value.trim().slice(0, 10).split('-').map(Number);
  // JavaScript otherwise normalizes impossible dates such as February 30.
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (year < 100 || month < 1 || month > 12 || day < 1 || day > daysInMonth) throw new Error('Observation date does not exist or is outside the supported range.');
  const date = new Date(value.trim());
  if (!Number.isFinite(date.getTime()) || date.getTime() > Date.now()) throw new Error('Observation time must be valid and must not be in the future.');
  return date.toISOString();
}

export function requestId() {
  // Identity only; no measurement or prediction is generated. Reuse for every retry.
  return `record-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
}

export function retryId(pendingId: string | null, create = requestId) {
  return pendingId ?? create();
}

export function captureObservation(date = new Date()) {
  const offset = -date.getTimezoneOffset();
  const sign = offset >= 0 ? '+' : '-';
  const zone = `${sign}${String(Math.floor(Math.abs(offset) / 60)).padStart(2, '0')}:${String(Math.abs(offset) % 60).padStart(2, '0')}`;
  return { observedAt: date.toISOString(), observedTimezone: `${Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'} (UTC${zone})` };
}

const CROP_ALIASES: Record<string, string> = {
  'bell pepper': 'pepper',
  'pepper,_bell': 'pepper',
  'corn_(maize)': 'corn',
  maize: 'corn',
  'cherry_(including_sour)': 'cherry',
  citrus: 'orange',
};

export function normalizeCrop(cropName?: string | null): string {
  const cleaned = (cropName || '').trim().toLowerCase();
  return CROP_ALIASES[cleaned] || cleaned;
}

export function isTomato(plant: { crop_name?: string | null } | null) {
  return normalizeCrop(plant?.crop_name) === 'tomato';
}

export function isApple(plant: { crop_name?: string | null } | null) {
  return normalizeCrop(plant?.crop_name) === 'apple';
}

export function canAnalyzeCrop(
  health: { capabilities: { tomato_analysis?: boolean }; multi_crop_analysis?: boolean; apple_analysis?: boolean; supported_crops?: string[] } | null,
  cropName?: string | null,
): boolean {
  if (!health) return false;
  const normalized = normalizeCrop(cropName);
  if (!normalized) return false;
  if (health.supported_crops && health.supported_crops.length > 0) {
    return health.supported_crops.includes(normalized);
  }
  return normalized === 'tomato' && Boolean(health.capabilities.tomato_analysis);
}

export function scanBlockers(state: {
  busy: boolean; selected: { crop_name?: string | null } | null; image: unknown;
  validation: { is_valid: boolean } | null;
  suitability?: { status: string };
  health: { capabilities: { tomato_analysis: boolean; record_only: boolean }; multi_crop_analysis?: boolean; supported_crops?: string[] } | null;
  pendingAnalysis: boolean | null; temperature: string; humidity: string; soilType: string; condition: string;
}, analyze: boolean): string[] {
  const reasons: string[] = [];
  const multiCropReady = Boolean(state.health?.multi_crop_analysis || (state.health?.supported_crops && state.health.supported_crops.length > 1));
  if (state.busy) reasons.push('Please wait for the current operation.');
  if (state.pendingAnalysis !== null && state.pendingAnalysis !== analyze) reasons.push('Retry the same action or discard the draft after checking history.');
  if (!state.selected) reasons.push('Select a plant first.');
  if (analyze && !canAnalyzeCrop(state.health, state.selected?.crop_name)) {
    if (!state.health) {
      if (!isTomato(state.selected)) reasons.push('Select or create a plant with crop set to tomato.');
    } else if (multiCropReady) {
      reasons.push(`Select or create a plant with a supported crop (${state.health.supported_crops?.join(', ') || 'tomato, apple'}).`);
    } else if (isApple(state.selected)) {
      reasons.push('Apple analysis requires the 38-class checkpoint (plant_diseases_38.pt). Save without analysis or select a tomato plant.');
    } else if (state.health.capabilities.tomato_analysis) {
      reasons.push('Select or create a plant with crop set to tomato.');
    }
  }
  if (!state.health) reasons.push('Backend availability is unknown. Refresh connection status.');
  else if (analyze ? (!state.health.capabilities.tomato_analysis && !state.health.multi_crop_analysis) : !state.health.capabilities.record_only) {
    reasons.push(analyze ? 'Real tomato model unavailable. You can save without analysis.' : 'Record saving is unavailable.');
  }
  if (!state.image) reasons.push('Select a real photo.');
  else if (!state.validation?.is_valid) reasons.push('Validate the selected image successfully.');
  if (analyze && state.suitability?.status !== 'accepted') reasons.push('Plant suitability must be accepted before disease analysis. Check the selected photo.');
  if (state.temperature.trim() && (!Number.isFinite(Number(state.temperature)) || Number(state.temperature) < -50 || Number(state.temperature) > 70)) reasons.push('Temperature must be between -50 and 70°C.');
  if (state.humidity.trim() && (!Number.isFinite(Number(state.humidity)) || Number(state.humidity) < 0 || Number(state.humidity) > 100)) reasons.push('Humidity must be between 0 and 100%.');
  if (state.soilType.trim().length > 100) reasons.push('Soil type must be 100 characters or fewer.');
  if ((!analyze || state.condition) && !['Dry', 'Normal', 'Wet'].includes(state.condition)) reasons.push('Select the observed soil condition.');
  return reasons;
}

export function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function exportFilename(plantName: string | undefined | null, ext: 'csv' | 'json' | 'html'): string {
  const slug = (plantName || 'plant').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'plant';
  return `agrisense-${slug}-history.${ext}`;
}

export function formatPlantHistoryCsv(plant: Pick<Plant, 'id' | 'name' | 'crop_name'> | null, observations: ReadonlyArray<Observation>): string {
  const headers = [
    'plant_id', 'plant_name', 'crop_name', 'observation_id', 'observed_at', 'observed_timezone',
    'created_at', 'analysis_status', 'disease', 'severity', 'severity_scale', 'confidence',
    'predictor', 'is_mock', 'tracking_ref', 'temperature', 'humidity', 'soil_type',
    'soil_condition', 'notes', 'duplicate_of', 'image_path',
  ];
  const rows = observations.map(o => [
    plant?.id ?? o.plant_id, plant?.name ?? '', plant?.crop_name ?? '', o.id, o.observed_at ?? '',
    o.observed_timezone ?? '', o.created_at, o.analysis_status, o.disease ?? '', o.severity ?? '',
    o.severity_scale ?? '', o.confidence ?? '', o.predictor ?? '', o.is_mock, o.tracking_ref ?? '',
    o.temperature ?? '', o.humidity ?? '', o.soil_type ?? '', o.soil_condition ?? '',
    o.notes ?? '', o.duplicate_of ?? '', o.image_path,
  ].map(csvEscape).join(','));
  return [headers.join(','), ...rows].join('\n');
}

export function formatPlantHistoryJson(plant: Plant | null, observations: ReadonlyArray<Observation>, exportedAt = new Date().toISOString()): string {
  return JSON.stringify({
    exported_at: exportedAt,
    plant,
    observation_count: observations.length,
    observations,
  }, null, 2);
}

function htmlEscape(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatPlantReportHtml(
  plant: Pick<Plant, 'id' | 'name' | 'crop_name'> | null,
  observations: ReadonlyArray<Observation>,
  generatedAt = new Date().toISOString(),
): string {
  const rows = [...observations].reverse();
  const tableRows = rows.map(item => {
    const labels = recordLabels(item);
    const when = htmlEscape(new Date(item.observed_at || item.created_at).toLocaleString());
    const score = item.confidence !== null && item.analysis_status !== 'not_requested'
      ? `${Number(item.confidence.toFixed(1))}%`
      : '—';
    const sev = item.severity !== null && item.analysis_status !== 'not_requested'
      ? `${item.severity}%`
      : '—';
    return `<tr>
      <td>${when}</td>
      <td>${htmlEscape(labels.disease)}</td>
      <td>${htmlEscape(score)}</td>
      <td>${htmlEscape(sev)}</td>
      <td>${htmlEscape(item.notes || '—')}</td>
    </tr>`;
  }).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>AgriSense Health Report — ${htmlEscape(plant?.name || 'Plant')}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #15221B; margin: 32px auto; max-width: 820px; padding: 0 20px; line-height: 1.5; }
    .header { border-bottom: 2px solid #1B5E42; padding-bottom: 12px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: baseline; }
    .brand { font-size: 22px; font-weight: 800; color: #1B5E42; }
    .meta { color: #5D6C63; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin: 18px 0; font-size: 13.5px; }
    th { background: #E3EFE7; color: #1B5E42; text-align: left; padding: 10px; border-bottom: 1px solid #CBE0D2; }
    td { padding: 10px; border-bottom: 1px solid #DCE3DA; vertical-align: top; }
    .note { background: #F2F8F3; border: 1px solid #CBE0D2; border-radius: 10px; padding: 12px; font-size: 12.5px; color: #2F4F3C; }
    @media print { body { margin: 12px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">AgriSense Plant Health Report</div>
      <div class="meta">${htmlEscape(plant?.name || 'Selected Plant')} · Crop: ${htmlEscape(plant?.crop_name || 'Not recorded')}</div>
    </div>
    <div class="meta">Generated ${htmlEscape(new Date(generatedAt).toLocaleString())}</div>
  </div>
  <table>
    <thead>
      <tr><th>Observed</th><th>Condition</th><th>Score</th><th>Severity</th><th>Notes</th></tr>
    </thead>
    <tbody>${tableRows || '<tr><td colspan="5">No observations recorded yet.</td></tr>'}</tbody>
  </table>
  <div class="note">
    Experimental AI screening and pixel severity summary — not a verified laboratory diagnosis. Share this log with your local agricultural extension adviser for local confirmation.
  </div>
</body>
</html>`;
}

export function followUpCareReminder(
  records: ReadonlyArray<Observation> | undefined,
  nowMs = Date.now(),
): { due: boolean; message: string; daysSince: number } | null {
  if (!records || !records.length) return null;
  const sorted = [...records].sort((a, b) => (b.observed_at || b.created_at).localeCompare(a.observed_at || a.created_at));
  const latest = sorted[0];
  if (!latest || latest.is_mock || latest.analysis_status !== 'completed' || !latest.disease) return null;
  const key = latest.disease.toLowerCase();
  const isHealthy = key === 'healthy' || key.endsWith('___healthy') || key.startsWith('fresh_');
  if (isHealthy) return null;

  const ts = Date.parse(latest.observed_at || latest.created_at);
  const daysSince = Number.isFinite(ts) ? Math.max(0, Math.floor((nowMs - ts) / 86_400_000)) : 0;
  const label = formatDiseaseLabel(latest.disease);
  if (daysSince >= 5) {
    return {
      due: true,
      daysSince,
      message: `It has been ${daysSince} days since ${label} was detected. Take a follow-up photo to check if severity is improving.`,
    };
  }
  return {
    due: false,
    daysSince,
    message: `Latest scan detected ${label}. After applying care steps, scan the same leaf or branch again in 5–7 days to compare recovery.`,
  };
}
