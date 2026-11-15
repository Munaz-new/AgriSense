import React from 'react';
import { Text, View } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { progressionLabel, recordLabels } from '../recordState';
import { s, colors } from '../theme';
import { Button, Field, Title, date } from '../components/UI';

export function HealthScreen({ j }: { j: Journal }) {
  const p = j.progress;
  const isComparable = Boolean(p && ['improving', 'worsening', 'stable'].includes(p.status) && p.delta !== null && Number.isFinite(p.delta));
  const timelineRecords = (p?.timeline && p.timeline.length > 0)
    ? p.timeline
    : j.observations.filter(o => !j.progressRef || o.tracking_ref === j.progressRef);

  return <>
    <Title title="Health dashboard" subtitle={`${j.selected?.name || 'Plant'} · One plant, observed over time`} />
    <View style={s.card}>
      <View style={s.between}>
        <Text style={s.eyebrow}>Severity comparison</Text>
        {isComparable && p && (
          <View style={[
            s.badge,
            p.status === 'improving' ? { backgroundColor: colors.pale } :
            p.status === 'worsening' ? { backgroundColor: colors.errorPaper } :
            { backgroundColor: '#EEF2F0' }
          ]}>
            <Text style={[
              s.badgeText,
              p.status === 'improving' ? { color: colors.green } :
              p.status === 'worsening' ? { color: colors.error } :
              { color: colors.muted }
            ]}>
              {p.status.toUpperCase()}
            </Text>
          </View>
        )}
      </View>
      {p && <>
        <Text style={s.heading}>{progressionLabel(p)}</Text>
        {isComparable && (
          <View style={s.row}>
            <Text style={s.metric}>
              {p.delta! > 0 ? `+${p.delta}%` : `${p.delta}%`}
            </Text>
            <View style={s.flex}>
              <Text style={s.body}>
                {p.status === 'improving' ? 'Severity decreased' : p.status === 'worsening' ? 'Severity increased' : 'Severity unchanged'}
              </Text>
              <Text style={s.muted}>
                {p.previous_severity}% → {p.latest_severity}% ({p.abs_change ?? Math.abs(p.delta!)} pt difference)
              </Text>
            </View>
          </View>
        )}
        <Text style={s.body}>{j.observations.length >= 2 && j.observations.every(o => o.severity === null) ? 'Progression unavailable because severity was not measured.' : p.message}</Text>
        {p.previous_observed_at && p.latest_observed_at && <Text style={s.muted}>{date(p.previous_observed_at)} → {date(p.latest_observed_at)}</Text>}
        {isComparable && (
          <Text style={s.notice}>Experimental AI measurement · Not a whole-plant diagnosis · Based on pixel lesion-to-leaf ratio.</Text>
        )}
      </>}
      <Text style={s.muted}>Health comparison requires validated severity measurements of the same leaf or site. Environmental context alone cannot establish progression.</Text>
      <Field label="Leaf / site reference to compare" value={j.progressRef} setValue={j.setProgressRef} disabled={j.busy} />
      <Button title="Refresh comparison" secondary disabled={j.busy} onPress={() => void j.openHistory('dashboard')} />
    </View>

    <View style={s.card}>
      <Text style={s.heading}>Progression Timeline</Text>
      <Text style={s.muted}>
        {timelineRecords.length} observation{timelineRecords.length === 1 ? '' : 's'} {j.progressRef ? `for '${j.progressRef}'` : 'total'} · Severity progression chart
      </Text>
      {!timelineRecords.length && <Text style={s.body}>No observations recorded for this selection.</Text>}
      {timelineRecords.map((item, index) => {
        const obsTime = ('observed_at' in item ? item.observed_at : null) || ('created_at' in item ? (item as any).created_at : null);
        const hasSeverity = item.severity !== null && item.severity !== undefined;
        const sevPct = hasSeverity ? Math.min(100, Math.max(0, item.severity!)) : 0;
        const barColor = !hasSeverity ? colors.line : sevPct === 0 ? colors.green : sevPct < 15 ? '#D97706' : colors.error;

        return (
          <View key={item.id} style={s.section}>
            {index > 0 && <View style={s.divider} />}
            <View style={s.between}>
              <View style={s.flex}>
                <Text style={s.label}>
                  Observation {index + 1} {item.tracking_ref ? `(${item.tracking_ref})` : ''}
                </Text>
                <Text style={s.muted}>{obsTime ? date(obsTime) : 'Time unavailable'}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[s.label, hasSeverity ? { color: barColor } : { color: colors.muted }]}>
                  {hasSeverity ? `${sevPct.toFixed(1)}% severity` : 'Not measured'}
                </Text>
                {item.disease && (
                  <Text style={s.muted}>{item.disease}</Text>
                )}
              </View>
            </View>
            {hasSeverity ? (
              <View style={{ height: 10, width: '100%', backgroundColor: '#E4E8E2', borderRadius: 5, overflow: 'hidden' }}>
                <View style={{ height: '100%', width: `${Math.max(sevPct, 2)}%`, backgroundColor: barColor, borderRadius: 5 }} />
              </View>
            ) : (
              <Text style={s.muted}>Severity not measured for this observation</Text>
            )}
            {item.is_mock && <Text style={s.notice}>Synthetic historical record · excluded from real progression</Text>}
          </View>
        );
      })}
    </View>

    <View style={s.card}>
      <Text style={s.heading}>Recorded history</Text>
      <Text style={s.muted}>{j.observations.length} observations · Oldest → newest</Text>
      {!j.observations.length && <Text style={s.body}>No observations yet.</Text>}
      {j.observations.map((o, i) => <View key={o.id} style={s.section}>
        <View style={s.divider} />
        <Text style={s.label}>Observation {i + 1}</Text>
        <Text style={s.muted}>{date(o.observed_at || o.created_at)}{!o.observed_at ? ' (save time)' : ''}</Text>
        <Text style={s.body}>{recordLabels(o).severity}</Text>
        {o.is_mock && <Text style={s.notice}>Synthetic historical record · excluded from real progression</Text>}
      </View>)}
    </View>
    <Button title="Full observation history" disabled={j.busy} onPress={() => void j.openHistory('history')} />
  </>;
}
