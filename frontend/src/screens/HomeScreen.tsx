import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { colors, s } from '../theme';
import { Button } from '../components/UI';
import { ObservationCard } from '../components/ObservationCard';
import { followUpCareReminder } from '../recordState';
import { getAppStrings } from '../treatmentGuidance';

export function HomeScreen({ j }: { j: Journal }) {
  const strings = getAppStrings(j.language || 'en');
  const all = Object.values(j.records)
    .flat()
    .sort((a, b) => (b.observed_at || b.created_at).localeCompare(a.observed_at || a.created_at));
  const reminder = followUpCareReminder(j.selected ? j.records[j.selected.id] : undefined);
  const online = Boolean(j.health?.capabilities.record_only);

  return (
    <>
      <View style={s.hero}>
        <Text style={s.heroTitle}>{strings.heroHeadline}</Text>
        <Text style={s.heroBody}>
          Take or upload a plant leaf or fruit photo for instant disease detection, animated care video clips, and treatment steps.
        </Text>
        <View style={{ paddingTop: 4 }}>
          <Button
            title={strings.scanPlantBtn}
            icon="scan"
            iconVariant="dashboard"
            secondary
            disabled={j.busy || !online}
            onPress={() => j.startScan()}
          />
        </View>
      </View>

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: colors.white,
          borderRadius: 16,
          paddingVertical: 12,
          paddingHorizontal: 14,
          borderWidth: 1,
          borderColor: 'rgba(19, 32, 25, 0.06)',
          gap: 12,
        }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => j.navigate('plants')}
          style={{ flex: 1, alignItems: 'center', gap: 2 }}
        >
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.ink }}>{j.plants.length}</Text>
          <Text style={s.muted}>My Plants</Text>
        </Pressable>
        <View style={{ width: 1, height: 28, backgroundColor: 'rgba(19, 32, 25, 0.08)' }} />
        <Pressable
          accessibilityRole="button"
          onPress={() => (j.selected ? void j.openHistory('history') : j.navigate('plants'))}
          style={{ flex: 1, alignItems: 'center', gap: 2 }}
        >
          <Text style={{ fontSize: 20, fontWeight: '800', color: colors.ink }}>{all.length}</Text>
          <Text style={s.muted}>Saved Scans</Text>
        </Pressable>
        {j.selected && (
          <>
            <View style={{ width: 1, height: 28, backgroundColor: 'rgba(19, 32, 25, 0.08)' }} />
            <Pressable
              accessibilityRole="button"
              onPress={() => void j.openHistory('dashboard')}
              style={{ flex: 1.2, alignItems: 'center', gap: 2 }}
            >
              <Text numberOfLines={1} style={{ fontSize: 13.5, fontWeight: '700', color: colors.green }}>
                {j.selected.name}
              </Text>
              <Text style={s.muted}>Dashboard →</Text>
            </Pressable>
          </>
        )}
      </View>

      {reminder?.due && (
        <View
          style={{
            backgroundColor: '#FEF4E6',
            borderRadius: 16,
            padding: 14,
            gap: 8,
            borderWidth: 1,
            borderColor: '#F5D5A6',
          }}
        >
          <Text style={[s.eyebrow, { color: '#9A5B13' }]}>Follow-up check due</Text>
          <Text style={s.body}>{reminder.message}</Text>
          <Button
            title="Rescan leaf now"
            compact
            disabled={j.busy || !online}
            onPress={() => j.startScan(j.selected || undefined)}
          />
        </View>
      )}

      <View style={s.section}>
        <View style={s.between}>
          <Text style={s.heading}>Recent scans</Text>
          {j.selected && all.length > 0 && (
            <Pressable accessibilityRole="button" onPress={() => void j.openHistory('history')}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: colors.green }}>See all →</Text>
            </Pressable>
          )}
        </View>
        {all.slice(0, 3).map(o => (
          <ObservationCard
            key={o.id}
            observation={o}
            plant={j.plants.find(p => p.id === o.plant_id)}
            compact
          />
        ))}
        {!all.length && (
          <View style={s.card}>
            <Text style={s.muted}>No plant scans yet. Tap Scan Plant above to check your first leaf or fruit.</Text>
          </View>
        )}
      </View>

      <View style={{ paddingHorizontal: 4, gap: 6 }}>
        <Text style={s.muted}>{j.health?.analysis_message || 'Connect to the backend to check analysis availability.'}</Text>
        <Pressable accessibilityRole="button" disabled={j.busy} onPress={() => void j.refresh()} style={{ alignSelf: 'flex-start' }}>
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.green }}>↻ Refresh connection</Text>
        </Pressable>
      </View>
    </>
  );
}
