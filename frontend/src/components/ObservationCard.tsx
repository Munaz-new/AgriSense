import React from 'react';
import { Image, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { API_URL, Observation, Plant } from '../api';
import { TreatmentGuidance } from './TreatmentGuidance';
import type { GuideLanguage } from '../treatmentGuidance';
import { recordLabels } from '../recordState';
import { colors as fallbackColors, getProductPhotoShadow, s as fallbackStyles, useTheme } from '../theme';
import { Badge, date } from './UI';
import { Icon } from './Icon';

export const ObservationCard = React.memo(function ObservationCard({
  observation: o,
  plant,
  compact = false,
  onPress,
  onDelete,
  deleteDisabled = false,
  language,
  onChangeLanguage,
}: {
  observation: Observation;
  plant?: Plant | null;
  compact?: boolean;
  onPress?: () => void;
  onDelete?: () => void;
  deleteDisabled?: boolean;
  language?: GuideLanguage;
  onChangeLanguage?: (next: GuideLanguage) => void;
}) {
  const { width } = useWindowDimensions();
  const isCompact = width < 460;
  const isEditorialSplit = !compact && width >= 760;
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  const isDark = theme?.isDark || false;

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
  const healthyColor = isDark ? '#30D158' : '#1E8E3E';
  const sevColor = !hasSeverity
    ? colors.muted
    : sevPct === 0
      ? healthyColor
      : sevPct < 15
        ? colors.amber || '#9A4B00'
        : colors.error;

  const overlaySupported = hasSeverity && !o.is_mock && !overlayUnavailable;
  const displayedPhotoUri =
    showOverlay && overlaySupported
      ? `${API_URL}/observations/${encodeURIComponent(o.id)}/overlay.png`
      : `${API_URL}${o.image_path}`;

  const softBox = colors.surfaceSoft || '#F5F8F5';
  const strongSurface = colors.glassStrong || '#FFFFFF';
  const borderLine = colors.line || 'rgba(15,28,21,0.09)';
  const trackBg = colors.progressTrack || '#E1E8E2';

  const photoPane = !compact && (
    <View style={{ gap: 10 }}>
      <View
        style={[
          {
            borderRadius: 14,
            overflow: 'hidden',
            backgroundColor: colors.pale || '#EDF3EE',
            borderWidth: 1,
            borderColor: colors.glassBorder || borderLine,
          },
          getProductPhotoShadow?.(isDark) || {},
        ]}
      >
        <Image
          accessibilityLabel={showOverlay && overlaySupported ? 'AI spot highlight overlay photo' : 'Recorded plant photo'}
          source={{ uri: displayedPhotoUri }}
          style={[s.photo, isEditorialSplit && { height: 260 }]}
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
              backgroundColor: colors.pillBg || '#EEF2EE',
              padding: 4,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: borderLine,
            }}
            accessibilityRole="radiogroup"
            accessibilityLabel="Photo view mode"
          >
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: !showOverlay }}
              onPress={() => setShowOverlay(false)}
              style={{
                minHeight: 42,
                justifyContent: 'center',
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: !showOverlay ? strongSurface : 'transparent',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: !showOverlay ? colors.ink : colors.muted }}>
                Original Photo
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: showOverlay }}
              onPress={() => setShowOverlay(true)}
              style={{
                minHeight: 42,
                justifyContent: 'center',
                paddingHorizontal: 14,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: showOverlay ? (colors.greenBright || colors.green) : 'transparent',
              }}
            >
              <Text style={{ fontSize: 13, fontWeight: '700', color: showOverlay ? '#FFFFFF' : colors.green }}>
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
  );

  const diagnosticPane = !compact && (
    <View style={{ gap: 14 }}>
      <View style={s.between}>
        <Badge tone={o.analysis_status === 'completed' ? (isHealthy ? 'green' : 'amber') : 'neutral'}>
          {statusLabel}
        </Badge>
      </View>

      <View style={{ gap: 4 }}>
        <Text style={s.eyebrow}>Detected condition</Text>
        <Text style={[s.heading, { fontSize: 22, lineHeight: 28, fontWeight: '700' }]}>{labels.disease}</Text>
      </View>

      {o.diagnosis && (
        <View
          style={{
            backgroundColor: colors.pale || '#F3F8F4',
            borderRadius: 14,
            padding: 14,
            gap: 6,
            borderWidth: 1,
            borderColor: colors.glassBorder || '#CBE0D2',
          }}
        >
          <Text style={[s.eyebrow, { color: colors.green }]}>Plant &amp; disease profile</Text>
          <Text style={s.heading}>
            {o.diagnosis.plant_common_name}
            {o.diagnosis.plant_scientific_name ? ` (${o.diagnosis.plant_scientific_name})` : ''}
          </Text>
          <Text style={s.muted}>
            Part: {o.diagnosis.plant_part.replace(/_/g, ' ')}
            {o.diagnosis.causal_agent ? ` · Cause: ${o.diagnosis.causal_agent}` : ''}
          </Text>
          {!!o.diagnosis.symptoms?.length && (
            <View style={{ gap: 3, paddingTop: 4 }}>
              <Text style={[s.label, { fontSize: 12.5 }]}>Observed symptoms</Text>
              {o.diagnosis.symptoms.map((sym, idx) => (
                <Text key={`${o.id}:sym:${idx}`} style={[s.body, { fontSize: 13.5, lineHeight: 19 }]}>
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
            backgroundColor: softBox,
            borderRadius: 14,
            padding: 13,
            gap: 7,
            borderWidth: 1,
            borderColor: borderLine,
          }}
        >
          <Text style={s.eyebrow}>Match confidence</Text>
          <Text style={[s.body, { fontWeight: '600', fontSize: 13.5 }]}>{labels.confidence}</Text>
          {hasConfidence && (
            <View style={{ height: 5, backgroundColor: trackBg, borderRadius: 4, overflow: 'hidden' }}>
              <View style={{ height: '100%', width: `${confPct}%`, backgroundColor: colors.greenBright || colors.green, borderRadius: 4 }} />
            </View>
          )}
        </View>

        <View
          style={{
            flex: isCompact ? undefined : 1,
            backgroundColor: softBox,
            borderRadius: 14,
            padding: 13,
            gap: 7,
            borderWidth: 1,
            borderColor: borderLine,
          }}
        >
          <Text style={s.eyebrow}>Leaf lesion severity</Text>
          <Text style={[s.body, { fontWeight: '600', fontSize: 13.5 }, hasSeverity && { color: sevColor }]}>{labels.severity}</Text>
          {hasSeverity && (
            <View style={{ height: 5, backgroundColor: trackBg, borderRadius: 4, overflow: 'hidden' }}>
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
  );

  const cardContent = (
    <View
      style={[
        s.card,
        compact && { padding: 16, gap: 12, flex: 1, justifyContent: 'space-between' },
      ]}
    >
      <View style={[s.row, { alignItems: compact ? 'flex-start' : 'center', gap: 12 }]}>
        {compact && (
          <View style={[{ borderRadius: 12, overflow: 'hidden' }, getProductPhotoShadow?.(isDark) || {}]}>
            <Image
              accessibilityLabel="Recorded plant photo"
              source={{ uri: `${API_URL}${o.image_path}` }}
              style={s.thumbnail}
            />
          </View>
        )}
        <View style={[s.flex, { gap: 3 }]}>
          <Text style={[s.heading, compact && { fontSize: 17, lineHeight: 22 }]} numberOfLines={2}>
            {plant?.name || 'Plant observation'}
          </Text>
          <Text style={[s.muted, compact && { fontSize: 13, lineHeight: 18 }]} numberOfLines={compact ? 1 : undefined}>
            {plant?.crop_name || 'Crop not recorded'} · {date(o.observed_at || o.created_at)}
            {!compact && !o.observed_at ? ' · saved' : ''}
          </Text>
          {compact && o.analysis_status === 'completed' && (
            <View style={{ gap: 2, paddingTop: 2 }}>
              <Text
                numberOfLines={2}
                style={{ fontSize: 14, fontWeight: '600', color: isHealthy ? healthyColor : colors.amber || '#9A4B00' }}
              >
                {labels.disease}
              </Text>
              {hasConfidence && (
                <Text style={[s.muted, { fontSize: 13, fontWeight: '400' }]}>
                  Prediction score: {Number(o.confidence!.toFixed(1))}%
                </Text>
              )}
            </View>
          )}
        </View>
      </View>

      {compact && (
        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
          <Badge tone={o.analysis_status === 'completed' ? (isHealthy ? 'green' : 'amber') : 'neutral'}>
            {statusLabel}
          </Badge>
          {o.duplicate_of && <Badge tone="neutral">Repeat photo</Badge>}
        </View>
      )}

      {!compact && (
        <>
          {isEditorialSplit ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 18 }}>
              <View style={{ width: '44%', minWidth: 250 }}>{photoPane}</View>
              <View style={{ flex: 1, minWidth: 0 }}>{diagnosticPane}</View>
            </View>
          ) : (
            <>
              {photoPane}
              {diagnosticPane}
            </>
          )}

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'flex-start',
              gap: 10,
              backgroundColor: softBox,
              borderRadius: 12,
              padding: 13,
              borderWidth: 1,
              borderColor: borderLine,
            }}
          >
            <View style={{ paddingTop: 2 }}>
              <Icon name="info" size={16} color={colors.muted} />
            </View>
            <Text style={[s.muted, { flex: 1, fontSize: 12.5, lineHeight: 19 }]}>
              {o.analysis_status === 'not_requested' && !o.is_mock
                ? 'Recorded without validated disease analysis.'
                : labels.notice}
            </Text>
          </View>

          <TreatmentGuidance observation={o} language={language} onChangeLanguage={onChangeLanguage} />

          <View style={s.divider} />

          <View
            style={{
              backgroundColor: softBox,
              borderRadius: 14,
              padding: 13,
              gap: 6,
              borderWidth: 1,
              borderColor: borderLine,
            }}
          >
            <Text style={s.eyebrow}>Observation details</Text>
            <Text style={s.muted}>
              {o.observed_at ? `Observed ${date(o.observed_at)}` : 'Observation time not supplied'}
              {' · '}Saved {date(o.created_at)}
              {o.observed_timezone ? ` · ${o.observed_timezone}` : ''}
            </Text>
            <Text style={s.muted}>
              {o.temperature === null ? 'Temperature not recorded' : `${o.temperature}°C`} ·{' '}
              {o.humidity === null ? 'Humidity not recorded' : `${o.humidity}% humidity`} ·{' '}
              {o.soil_type ? `${o.soil_type} soil` : 'Soil type not recorded'} ·{' '}
              {o.soil_condition || 'Soil condition not recorded'}
            </Text>
            {o.tracking_ref && <Text style={s.body}>Leaf / site: {o.tracking_ref}</Text>}
            {o.notes && <Text style={s.body}>{o.notes}</Text>}
            <Text style={[s.muted, { fontSize: 11.5 }]}>ID: {o.id} · Environment is user-entered context only.</Text>

            {(o.predictor || o.checkpoint_id || o.severity_source) && (
              <View style={{ gap: 6, paddingTop: 4 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showAiMeta }}
                  onPress={() => setShowAiMeta(!showAiMeta)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 48, paddingVertical: 6 }}
                >
                  <View style={{ transform: [{ rotate: showAiMeta ? '90deg' : '0deg' }] }}>
                    <Icon name="arrow" size={14} color={colors.green} />
                  </View>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.green }}>
                    {showAiMeta ? 'Hide AI technical provenance' : 'Show AI technical provenance'}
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

      {!compact && o.duplicate_of && (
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
              minHeight: 48,
              alignSelf: 'flex-start',
              paddingHorizontal: 16,
              borderRadius: 9999,
              borderWidth: 1,
              borderColor: colors.errorBorder || '#E4C9C6',
              backgroundColor: colors.errorPaper || (isDark ? 'rgba(239,68,68,0.16)' : '#FFF7F6'),
              flexDirection: 'row',
              alignItems: 'center',
              gap: 8,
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

  if (compact && onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Open history for ${plant?.name || 'plant observation'}`}
        onPress={onPress}
        style={({ pressed }) => [{ flex: 1, opacity: pressed ? 0.9 : 1 }]}
      >
        {cardContent}
      </Pressable>
    );
  }
  return cardContent;
});
