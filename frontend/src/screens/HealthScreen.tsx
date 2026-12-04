import React from 'react';
import { Platform, Share, Text, View } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { progressionLabel, recordLabels, formatDiseaseLabel, followUpCareReminder, exportFilename, formatPlantReportHtml } from '../recordState';
import { colors as fallbackColors, s as fallbackStyles, useTheme } from '../theme';
import { Button, Field, Title, date } from '../components/UI';
import { DashboardTable } from '../components/DashboardTable';

export function HealthScreen({ j }: { j: Journal }) {
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;

  const p = j.progress;
  const isComparable = Boolean(
    p && ['improving', 'worsening', 'stable'].includes(p.status) && p.delta !== null && Number.isFinite(p.delta),
  );
  const timelineRecords =
    p?.timeline && p.timeline.length > 0
      ? p.timeline
      : j.observations.filter(o => !j.progressRef || o.tracking_ref === j.progressRef);
  const reminder = followUpCareReminder(j.observations);
  const [reportNotice, setReportNotice] = React.useState('');

  const softSurface = colors.surfaceSoft || '#F6F8F5';
  const borderLine = colors.line || '#DCE3DA';
  const trackBg = colors.progressTrack || '#E4E8E2';

  async function openReport() {
    if (!j.selected || !j.observations.length) return;
    const filename = exportFilename(j.selected.name, 'html');
    const html = formatPlantReportHtml(j.selected, j.observations);
    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined' && typeof Blob !== 'undefined') {
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        try {
          const opened = typeof window !== 'undefined' ? window.open(url, '_blank', 'noopener,noreferrer') : null;
          if (opened) {
            setReportNotice(`Opened printable report for ${j.selected.name}. Use Ctrl+P / Save as PDF.`);
            return;
          }
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          link.remove();
          setReportNotice(`Downloaded printable report (${filename}).`);
        } finally {
          setTimeout(() => URL.revokeObjectURL(url), 4000);
        }
        return;
      }
      await Share.share({ title: filename, message: `${j.selected.name} (${j.observations.length} observations)` });
    } catch {
      setReportNotice('Could not open printable report on this device.');
    }
  }

  return (
    <>
      <Title title="Health dashboard" subtitle={`${j.selected?.name || 'Plant'} · One plant, observed over time`} />
      {reminder && (
        <View
          style={{
            backgroundColor: reminder.due ? (colors.amberPaper || '#FEF4E6') : (colors.pale || '#F2F8F3'),
            borderRadius: 16,
            padding: 15,
            gap: 8,
            borderWidth: 1,
            borderColor: reminder.due ? (colors.amberBorder || '#F5D5A6') : (colors.glassBorder || '#CBE0D2'),
          }}
        >
          <Text style={[s.eyebrow, { color: reminder.due ? (colors.amber || '#9A5B13') : colors.green }]}>
            {reminder.due ? 'Follow-up check due' : 'Follow-up care reminder'}
          </Text>
          <Text style={s.body}>{reminder.message}</Text>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button
              title="Scan follow-up photo"
              compact
              secondary={!reminder.due}
              disabled={j.busy || !j.health?.capabilities.record_only}
              onPress={() => j.startScan(j.selected || undefined)}
            />
          </View>
        </View>
      )}
      <DashboardTable plant={j.selected} observations={j.observations} />
      {j.observations.length > 0 && (
        <View style={s.section}>
          <Button title="Printable Health Report" secondary compact disabled={j.busy} onPress={() => void openReport()} />
          {!!reportNotice && <Text style={s.notice}>{reportNotice}</Text>}
        </View>
      )}

      <View style={s.card}>
        <View style={s.between}>
          <Text style={s.eyebrow}>Severity comparison</Text>
          {isComparable && p && (
            <View
              style={[
                s.badge,
                p.status === 'improving'
                  ? { backgroundColor: colors.pale || '#E3EFE7', borderColor: colors.glassBorder || '#CBE0D2' }
                  : p.status === 'worsening'
                    ? { backgroundColor: colors.errorPaper || '#FDEEEC', borderColor: colors.errorBorder || '#F4CECA' }
                    : { backgroundColor: colors.pillBg || '#EEF2F0', borderColor: borderLine },
              ]}
            >
              <Text
                style={[
                  s.badgeText,
                  p.status === 'improving'
                    ? { color: colors.green }
                    : p.status === 'worsening'
                      ? { color: colors.error }
                      : { color: colors.muted },
                ]}
              >
                {p.status.toUpperCase()}
              </Text>
            </View>
          )}
        </View>

        {p && (
          <>
            <Text style={s.heading}>{progressionLabel(p)}</Text>
            {isComparable && (
              <View
                style={[
                  s.row,
                  {
                    backgroundColor: softSurface,
                    borderRadius: 16,
                    padding: 14,
                    borderWidth: 1,
                    borderColor: borderLine,
                  },
                ]}
              >
                <Text
                  style={[
                    s.metric,
                    {
                      color:
                        p.status === 'improving' ? colors.green : p.status === 'worsening' ? colors.error : colors.ink,
                    },
                  ]}
                >
                  {p.delta! > 0 ? `+${p.delta}%` : `${p.delta}%`}
                </Text>
                <View style={s.flex}>
                  <Text style={[s.body, { fontWeight: '600' }]}>
                    {p.status === 'improving'
                      ? 'Severity decreased'
                      : p.status === 'worsening'
                        ? 'Severity increased'
                        : 'Severity unchanged'}
                  </Text>
                  <Text style={s.muted}>
                    {p.previous_severity}% → {p.latest_severity}% ({p.abs_change ?? Math.abs(p.delta!)} pt difference)
                  </Text>
                </View>
              </View>
            )}
            <Text style={s.body}>
              {j.observations.length >= 2 && j.observations.every(o => o.severity === null)
                ? 'Progression unavailable because severity was not measured.'
                : p.message}
            </Text>
            {p.previous_observed_at && p.latest_observed_at && (
              <Text style={s.muted}>
                {date(p.previous_observed_at)} → {date(p.latest_observed_at)}
              </Text>
            )}
            {isComparable && (
              <Text style={s.notice}>
                Experimental AI measurement · Not a whole-plant diagnosis · Based on pixel lesion-to-leaf ratio.
              </Text>
            )}
          </>
        )}

        <Text style={s.muted}>
          Health comparison requires validated severity measurements of the same leaf or site. Environmental context
          alone cannot establish progression.
        </Text>
        <Field label="Leaf / site reference to compare" value={j.progressRef} setValue={j.setProgressRef} disabled={j.busy} />
        <Button
          title="Refresh comparison"
          secondary
          compact
          disabled={j.busy}
          onPress={() => void j.openHistory('dashboard')}
        />
      </View>

      <View style={s.card}>
        <View style={s.between}>
          <Text style={s.heading}>Progression Timeline</Text>
          <Text style={[s.muted, { fontWeight: '600' }]}>
            {timelineRecords.length} {timelineRecords.length === 1 ? 'scan' : 'scans'}
          </Text>
        </View>
        <Text style={s.muted}>
          {timelineRecords.length} observation{timelineRecords.length === 1 ? '' : 's'}{' '}
          {j.progressRef ? `for '${j.progressRef}'` : 'total'} · Severity progression chart
        </Text>
        {!timelineRecords.length && <Text style={s.body}>No observations recorded for this selection.</Text>}
        {timelineRecords.map((item, index) => {
          const obsTime =
            ('observed_at' in item ? item.observed_at : null) || ('created_at' in item ? (item as any).created_at : null);
          const hasSeverity = item.severity !== null && item.severity !== undefined;
          const sevPct = hasSeverity ? Math.min(100, Math.max(0, item.severity!)) : 0;
          const barColor = !hasSeverity ? borderLine : sevPct === 0 ? colors.green : sevPct < 15 ? (colors.amber || '#D97706') : colors.error;

          return (
            <View
              key={item.id}
              style={{
                backgroundColor: softSurface,
                borderRadius: 14,
                padding: 13,
                gap: 8,
                borderWidth: 1,
                borderColor: borderLine,
              }}
            >
              <View style={{ gap: 4 }}>
                <View style={s.between}>
                  <Text style={s.label}>
                    Observation {index + 1} {item.tracking_ref ? `(${item.tracking_ref})` : ''}
                  </Text>
                  <Text style={[s.label, hasSeverity ? { color: barColor } : { color: colors.muted }]}>
                    {hasSeverity ? `${sevPct.toFixed(1)}% severity` : 'Not measured'}
                  </Text>
                </View>
                <Text style={s.muted}>{obsTime ? date(obsTime) : 'Time unavailable'}</Text>
                {item.disease && <Text style={[s.body, { fontSize: 13.5, fontWeight: '600' }]}>{formatDiseaseLabel(item.disease)}</Text>}
              </View>
              {hasSeverity ? (
                <View style={{ height: 9, width: '100%', backgroundColor: trackBg, borderRadius: 5, overflow: 'hidden' }}>
                  <View
                    style={{
                      height: '100%',
                      width: `${Math.max(sevPct, 3)}%`,
                      backgroundColor: barColor,
                      borderRadius: 5,
                    }}
                  />
                </View>
              ) : (
                <Text style={s.muted}>Severity not measured for this observation</Text>
              )}
              {item.is_mock && (
                <Text style={s.notice}>Synthetic historical record · excluded from real progression</Text>
              )}
            </View>
          );
        })}
      </View>

      <View style={s.card}>
        <Text style={s.heading}>Recorded history</Text>
        <Text style={s.muted}>{j.observations.length} observations · Oldest → newest</Text>
        {!j.observations.length && <Text style={s.body}>No observations yet.</Text>}
        {j.observations.map((o, i) => (
          <View key={o.id} style={s.section}>
            <View style={s.divider} />
            <View style={s.between}>
              <Text style={s.label}>Observation {i + 1}</Text>
              <Text style={s.muted}>
                {date(o.observed_at || o.created_at)}
                {!o.observed_at ? ' (save time)' : ''}
              </Text>
            </View>
            <Text style={s.body}>{recordLabels(o).severity}</Text>
            {o.is_mock && (
              <Text style={s.notice}>Synthetic historical record · excluded from real progression</Text>
            )}
          </View>
        ))}
      </View>

      <Button title="Full observation history" disabled={j.busy} onPress={() => void j.openHistory('history')} />
    </>
  );
}
