import React from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { API_URL, Observation, Plant } from '../api';
import { TreatmentGuidance } from './TreatmentGuidance';
import type { GuideLanguage } from '../treatmentGuidance';
import { recordLabels } from '../recordState';
import { colors, s } from '../theme';
import { Badge, date } from './UI';
import { Icon } from './Icon';

export function ObservationCard({
  observation: o,
  plant,
  compact = false,
  onDelete,
  deleteDisabled = false,
  language,
  onChangeLanguage,
}: {
  observation: Observation;
  plant?: Plant | null;
  compact?: boolean;
  onDelete?: () => void;
  deleteDisabled?: boolean;
  language?: GuideLanguage;
  onChangeLanguage?: (next: GuideLanguage) => void;
}) {
  const { width } = useWindowDimensions();
  const isCompact = width < 460;
  const labels = recordLabels(o);
  const [showOverlay, setShowOverlay] = React.useState(false);
  const [overlayUnavailable, setOverlayUnavailable] = React.useState(false);
  const [showAiMeta, setShowAiMeta] = React.useState(false);

  React.useEffect(() => {
    setShowOverlay(false);
    setOverlayUnavailable(false);
  }, [o.id]);

  const statusLabel = o.is_mock
    ? 'Historical synthetic record'
    : o.analysis_status === 'not_requested'
      ? 'Not assessed'
      : o.analysis_status === 'completed'
        ? 'Disease analysis completed'
        : 'Historical analysis';

  const isHealthy = Boolean(
    o.diagnosis ? o.diagnosis.is_healthy
      : o.disease && (o.disease.toLowerCase().includes('healthy') || o.disease.toLowerCase().startsWith('fresh_')),
  );
  const hasConfidence = o.confidence !== null && o.confidence !== undefined && o.analysis_status !== 'not_requested';
  const confPct = hasConfidence ? Math.min(100, Math.max(0, o.confidence!)) : 0;
  const hasSeverity = o.severity !== null && o.severity !== undefined && o.analysis_status !== 'not_requested';
  const sevPct = hasSeverity ? Math.min(100, Math.max(0, o.severity!)) : 0;
  const sevColor = !hasSeverity
    ? colors.muted
    : sevPct === 0
      ? colors.green
      : sevPct < 15
        ? '#B45309'
        : colors.error;

  const overlaySupported = hasSeverity && !o.is_mock && !overlayUnavailable;
  const displayedPhotoUri =
    showOverlay && overlaySupported
      ? `${API_URL}/observations/${encodeURIComponent(o.id)}/overlay.png`
      : `${API_URL}${o.image_path}`;

  return (
    <View style={s.card}>
      <View style={s.row}>
        {compact && (
          <Image
            accessibilityLabel="Recorded plant photo"
            source={{ uri: `${API_URL}${o.image_path}` }}
            style={s.thumbnail}
          />
        )}
        <View style={[s.flex, { gap: 4 }]}>
          <Text style={s.heading}>{plant?.name || 'Plant observation'}</Text>
          <Text style={s.muted}>
            {plant?.crop_name || 'Crop not recorded'} · {date(o.observed_at || o.created_at)}
            {!o.observed_at ? ' · saved' : ''}
          </Text>
          {compact && o.analysis_status === 'completed' && (
            <Text style={{ fontSize: 13, fontWeight: '700', color: isHealthy ? colors.green : '#9A5B13' }}>
              {labels.disease}
              {hasConfidence ? ` · ${Number(o.confidence!.toFixed(1))}%` : ''}
            </Text>
          )}
        </View>
      </View>

      {!compact && (
        <View style={{ gap: 10 }}>
          <View style={{ borderRadius: 18, overflow: 'hidden', backgroundColor: '#EDF3EE' }}>
            <Image
              accessibilityLabel={showOverlay && overlaySupported ? 'AI spot highlight overlay photo' : 'Recorded plant photo'}
              source={{ uri: displayedPhotoUri }}
              style={s.photo}
              onError={() => {
                if (showOverlay) {
                  setShowOverlay(false);
                  setOverlayUnavailable(true);
                }
              }}
            />
          </View>
          {overlaySupported && (
            <View style={{ gap: 6 }}>
              <View
                style={{
                  flexDirection: 'row',
                  gap: 4,
                  alignSelf: 'flex-start',
                  backgroundColor: '#EEF2EE',
                  padding: 4,
                  borderRadius: 12,
                }}
                accessibilityRole="radiogroup"
                accessibilityLabel="Photo view mode"
              >
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: !showOverlay }}
                  onPress={() => setShowOverlay(false)}
                  style={{
                    paddingHorizontal: 13,
                    paddingVertical: 6,
                    borderRadius: 9,
                    backgroundColor: !showOverlay ? '#FFFFFF' : 'transparent',
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: !showOverlay ? colors.ink : colors.muted }}>
                    Original Photo
                  </Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: showOverlay }}
                  onPress={() => setShowOverlay(true)}
                  style={{
                    paddingHorizontal: 13,
                    paddingVertical: 6,
                    borderRadius: 9,
                    backgroundColor: showOverlay ? colors.green : 'transparent',
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: showOverlay ? '#FFFFFF' : colors.green }}>
                    AI Spot Highlight
                  </Text>
                </Pressable>
              </View>
              {showOverlay && (
                <Text style={s.muted}>
                  Green = healthy leaf area detected · Red = spotted/damaged pixels counted for severity.
                </Text>
              )}
            </View>
          )}
        </View>
      )}

      <Badge tone={o.analysis_status === 'completed' ? (isHealthy ? 'green' : 'amber') : 'neutral'}>
        {statusLabel}
      </Badge>

      {!compact && (
        <>
          <View style={{ gap: 14 }}>
            <View style={{ gap: 4 }}>
              <Text style={s.eyebrow}>Detected condition</Text>
              <Text style={[s.heading, { fontSize: 23, lineHeight: 29 }]}>{labels.disease}</Text>
            </View>

            {o.diagnosis && (
              <View
                style={{
                  backgroundColor: '#F3F8F4',
                  borderRadius: 16,
                  padding: 15,
                  gap: 8,
                  borderWidth: 1,
                  borderColor: '#CBE0D2',
                }}
              >
                <Text style={[s.eyebrow, { color: colors.green }]}>Plant &amp; disease profile</Text>
                <Text style={s.heading}>
                  {o.diagnosis.plant_common_name}
                  {o.diagnosis.plant_scientific_name ? ` (${o.diagnosis.plant_scientific_name})` : ''}
                </Text>
                <Text style={s.muted}>
                  Part: {o.diagnosis.plant_part.replace('_', ' ')}
                  {o.diagnosis.causal_agent ? ` · Cause: ${o.diagnosis.causal_agent}` : ''}
                </Text>
                {!!o.diagnosis.symptoms?.length && (
                  <View style={{ gap: 4, paddingTop: 4 }}>
                    <Text style={[s.label, { fontSize: 13 }]}>Observed symptoms</Text>
                    {o.diagnosis.symptoms.map((sym, idx) => (
                      <Text key={`${o.id}:sym:${idx}`} style={s.body}>
                        • {sym}
                      </Text>
                    ))}
                  </View>
                )}
              </View>
            )}

            <View style={{ flexDirection: isCompact ? 'column' : 'row', gap: 10 }}>
              <View
                style={{
                  flex: isCompact ? undefined : 1,
                  backgroundColor: '#F5F8F5',
                  borderRadius: 14,
                  padding: 13,
                  gap: 7,
                }}
              >
                <Text style={s.eyebrow}>Match confidence</Text>
                <Text style={[s.body, { fontWeight: '600' }]}>{labels.confidence}</Text>
                {hasConfidence && (
                  <View style={{ height: 7, backgroundColor: '#E1E8E2', borderRadius: 4, overflow: 'hidden' }}>
                    <View style={{ height: '100%', width: `${confPct}%`, backgroundColor: colors.green, borderRadius: 4 }} />
                  </View>
                )}
              </View>

              <View
                style={{
                  flex: isCompact ? undefined : 1,
                  backgroundColor: '#F5F8F5',
                  borderRadius: 14,
                  padding: 13,
                  gap: 7,
                }}
              >
                <Text style={s.eyebrow}>Leaf lesion severity</Text>
                <Text style={[s.body, { fontWeight: '600' }, hasSeverity && { color: sevColor }]}>{labels.severity}</Text>
                {hasSeverity && (
                  <View style={{ height: 7, backgroundColor: '#E1E8E2', borderRadius: 4, overflow: 'hidden' }}>
                    <View
                      style={{
                        height: '100%',
                        width: `${Math.max(sevPct, 3)}%`,
                        backgroundColor: sevColor,
                        borderRadius: 4,
                      }}
                    />
                  </View>
                )}
              </View>
            </View>
          </View>

          <Text style={s.notice}>
            {o.analysis_status === 'not_requested' && !o.is_mock
              ? 'Recorded without validated disease analysis.'
              : labels.notice}
          </Text>

          <TreatmentGuidance observation={o} language={language} onChangeLanguage={onChangeLanguage} />

          <View style={s.divider} />

          <View
            style={{
              backgroundColor: '#F6F8F5',
              borderRadius: 16,
              padding: 16,
              gap: 8,
            }}
          >
            <Text style={s.eyebrow}>Observation details</Text>
            <Text style={s.muted}>
              {o.observed_at ? `Observed ${date(o.observed_at)}` : 'Observation time not supplied'}
              {'\n'}Saved {date(o.created_at)}
            </Text>
            {o.observed_timezone && <Text style={s.muted}>Captured timezone: {o.observed_timezone}</Text>}
            <Text style={s.muted}>Observation ID: {o.id}</Text>
            <Text style={s.body}>
              {o.temperature === null ? 'Temperature not recorded' : `${o.temperature}°C`} ·{' '}
              {o.humidity === null ? 'Humidity not recorded' : `${o.humidity}% humidity`}
              {'\n'}
              {o.soil_type ? `${o.soil_type} soil` : 'Soil type not recorded'} ·{' '}
              {o.soil_condition || 'Soil condition not recorded'}
            </Text>
            {o.tracking_ref && <Text style={s.body}>Leaf / site: {o.tracking_ref}</Text>}
            {o.notes && <Text style={s.body}>{o.notes}</Text>}
            <Text style={s.muted}>Environment is user-entered context only.</Text>

            {(o.predictor || o.checkpoint_id || o.severity_source) && (
              <View style={{ gap: 6, paddingTop: 4 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showAiMeta }}
                  onPress={() => setShowAiMeta(!showAiMeta)}
                  style={{ alignSelf: 'flex-start', paddingVertical: 4 }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.green }}>
                    {showAiMeta ? '▾ Hide AI technical provenance' : '▸ Show AI technical provenance'}
                  </Text>
                </Pressable>
                {showAiMeta && (
                  <View style={{ gap: 4 }}>
                    {o.predictor && <Text style={s.muted}>Analysis source: {o.predictor}</Text>}
                    {o.checkpoint_id && <Text style={s.muted}>Model artifact: {o.checkpoint_id}</Text>}
                    {o.severity_source && (
                      <Text style={s.muted}>
                        Severity provenance: {o.severity_source} ({o.severity_method || 'dual_stage_leaf_lesion_ratio'}) ·{' '}
                        {o.severity_version || 'v1-experimental'} [{o.severity_scale || 'percentage_leaf_area'}]
                      </Text>
                    )}
                  </View>
                )}
              </View>
            )}
          </View>
        </>
      )}

      {o.duplicate_of && (
        <Text style={s.notice}>
          This exact image was recorded previously for this plant. It is not new progression evidence.
        </Text>
      )}

      {!compact && onDelete && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Delete observation ${o.id}`}
          disabled={deleteDisabled}
          onPress={onDelete}
          style={({ pressed }) => [
            {
              minHeight: 42,
              alignSelf: 'flex-start',
              paddingHorizontal: 14,
              borderRadius: 9999,
              borderWidth: 1,
              borderColor: '#E4C9C6',
              backgroundColor: '#FFF7F6',
              flexDirection: 'row',
              alignItems: 'center',
              gap: 7,
              opacity: deleteDisabled || pressed ? 0.7 : 1,
            },
          ]}
        >
          <Icon name="trash" color={colors.error} size={16} />
          <Text style={[s.secondaryText, { color: colors.error, fontWeight: '600' }]}>Delete observation</Text>
        </Pressable>
      )}
    </View>
  );
}
