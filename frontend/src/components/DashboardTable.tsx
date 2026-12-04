import React from 'react';
import { ScrollView, Text, View, useWindowDimensions } from 'react-native';
import type { Observation, Plant } from '../api';
import { recordLabels } from '../recordState';
import { colors as fallbackColors, s as fallbackStyles, useTheme } from '../theme';
import { date } from './UI';

export function DashboardTable({ plant, observations }: { plant?: Plant | null; observations: ReadonlyArray<Observation> }) {
  const { width } = useWindowDimensions();
  const isPhone = width < 600;
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  const rows = React.useMemo(() => [...observations].reverse(), [observations]);
  if (!observations.length) return null;
  const cropLabel = plant?.crop_name ? plant.crop_name.charAt(0).toUpperCase() + plant.crop_name.slice(1) : 'Not set';
  const softBg = colors.surfaceSoft || '#F5F7F4';
  const strongGlass = colors.glassStrong || '#FFFFFF';
  const borderLine = colors.line || '#DCE3DA';

  return (
    <View style={s.card}>
      <View style={s.between}>
        <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
          <Text style={s.eyebrow}>Dashboard summary table</Text>
          <Text style={s.heading}>{plant?.name ? `${plant.name} (${cropLabel})` : 'Scan summary'}</Text>
        </View>
        <View
          style={{
            backgroundColor: colors.pale || '#E3EFE7',
            paddingHorizontal: 11,
            paddingVertical: 5,
            borderRadius: 9999,
            borderWidth: 1,
            borderColor: colors.glassBorder || '#CBE0D2',
          }}
        >
          <Text style={{ color: colors.green, fontSize: 11.5, fontWeight: '700' }}>
            {`${rows.length} ${rows.length === 1 ? 'record' : 'records'}`}
          </Text>
        </View>
      </View>

      <Text style={s.muted}>{`${rows.length} recorded observation${rows.length === 1 ? '' : 's'} · Newest first`}</Text>

      {isPhone ? (
        <View style={{ gap: 10 }}>
          {rows.map(item => {
            const labels = recordLabels(item);
            const timeText = date(item.observed_at || item.created_at);
            const scoreText =
              item.confidence !== null && item.analysis_status !== 'not_requested'
                ? `${Number(item.confidence.toFixed(1))}%`
                : '—';
            const sevText =
              item.severity !== null && item.analysis_status !== 'not_requested' ? `${item.severity}%` : '—';
            const isHealthy = Boolean(
              item.diagnosis
                ? item.diagnosis.is_healthy
                : item.disease &&
                  (item.disease.toLowerCase().includes('healthy') || item.disease.toLowerCase().startsWith('fresh_')),
            );
            const dotColor =
              item.analysis_status === 'not_requested' || !item.disease
                ? colors.muted
                : isHealthy
                  ? colors.green
                  : colors.amber || '#B45309';

            return (
              <View
                key={item.id}
                style={{
                  borderWidth: 1,
                  borderColor: borderLine,
                  borderRadius: 14,
                  padding: 13,
                  gap: 6,
                  backgroundColor: softBg,
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor }} />
                  <Text style={[s.body, { flex: 1, fontWeight: '700', fontSize: 14 }]}>{labels.disease}</Text>
                </View>
                <Text style={[s.muted, { fontSize: 12 }]}>{timeText} · {cropLabel}</Text>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', paddingTop: 2 }}>
                  <View style={{ backgroundColor: strongGlass, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4, borderWidth: 1, borderColor: borderLine }}>
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.ink }}>Score: {scoreText}</Text>
                  </View>
                  <View style={{ backgroundColor: strongGlass, borderRadius: 8, paddingHorizontal: 9, paddingVertical: 4, borderWidth: 1, borderColor: borderLine }}>
                    <Text style={{ fontSize: 12, fontWeight: '600', color: colors.muted }}>Severity: {sevText}</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexGrow: 1 }}>
          <View
            style={{
              minWidth: 520,
              flex: 1,
              borderWidth: 1,
              borderColor: borderLine,
              borderRadius: 14,
              overflow: 'hidden',
              backgroundColor: strongGlass,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: colors.pale || '#E3EFE7',
                paddingVertical: 10,
                paddingHorizontal: 14,
                gap: 10,
                borderBottomWidth: 1,
                borderBottomColor: borderLine,
              }}
            >
              <Text style={[s.eyebrow, { flex: 1.25, color: colors.green }]}>Date</Text>
              <Text style={[s.eyebrow, { flex: 0.75, color: colors.green }]}>Crop</Text>
              <Text style={[s.eyebrow, { flex: 1.7, color: colors.green }]}>Condition</Text>
              <Text style={[s.eyebrow, { flex: 0.65, textAlign: 'right', color: colors.green }]}>Score</Text>
              <Text style={[s.eyebrow, { flex: 0.7, textAlign: 'right', color: colors.green }]}>Severity</Text>
            </View>

            {rows.map((item, idx) => {
              const labels = recordLabels(item);
              const timeText = date(item.observed_at || item.created_at);
              const scoreText =
                item.confidence !== null && item.analysis_status !== 'not_requested'
                  ? `${Number(item.confidence.toFixed(1))}%`
                  : '—';
              const sevText =
                item.severity !== null && item.analysis_status !== 'not_requested' ? `${item.severity}%` : '—';
              const isHealthy = Boolean(
                item.diagnosis
                  ? item.diagnosis.is_healthy
                  : item.disease &&
                    (item.disease.toLowerCase().includes('healthy') || item.disease.toLowerCase().startsWith('fresh_')),
              );
              const dotColor =
                item.analysis_status === 'not_requested' || !item.disease
                  ? colors.muted
                  : isHealthy
                    ? colors.green
                    : colors.amber || '#B45309';

              return (
                <View
                  key={item.id}
                  style={{
                    flexDirection: 'row',
                    paddingVertical: 11,
                    paddingHorizontal: 14,
                    gap: 10,
                    backgroundColor: idx % 2 === 1 ? softBg : 'transparent',
                    borderTopWidth: idx === 0 ? 0 : 1,
                    borderTopColor: borderLine,
                    alignItems: 'center',
                  }}
                >
                  <Text style={[s.muted, { flex: 1.25, fontSize: 12 }]}>{timeText}</Text>
                  <Text style={[s.muted, { flex: 0.75, fontSize: 12 }]}>{cropLabel}</Text>
                  <View style={{ flex: 1.7, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dotColor }} />
                    <Text style={[s.body, { fontSize: 13, fontWeight: '600', flex: 1 }]}>{labels.disease}</Text>
                  </View>
                  <Text style={[s.body, { flex: 0.65, textAlign: 'right', fontWeight: '700', fontSize: 13 }]}>
                    {scoreText}
                  </Text>
                  <Text style={[s.muted, { flex: 0.7, textAlign: 'right', fontWeight: '600', fontSize: 13 }]}>
                    {sevText}
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </View>
  );
}
