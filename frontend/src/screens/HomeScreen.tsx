import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { colors as fallbackColors, s as fallbackStyles, useTheme } from '../theme';
import { Button } from '../components/UI';
import { Icon } from '../components/Icon';
import { ObservationCard } from '../components/ObservationCard';
import { followUpCareReminder } from '../recordState';
import { getAppStrings } from '../treatmentGuidance';

export function HomeScreen({ j }: { j: Journal }) {
  const { width } = useWindowDimensions();
  const isWideGrid = width >= 760;
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;

  const strings = getAppStrings(j.language || 'en');
  const all = Object.values(j.records)
    .flat()
    .sort((a, b) => (b.observed_at || b.created_at).localeCompare(a.observed_at || a.created_at));
  const reminder = followUpCareReminder(j.selected ? j.records[j.selected.id] : undefined);
  const online = Boolean(j.health?.capabilities.record_only);

  const cardSurface = colors.cardSurface || '#FFFFFF';
  const borderLine = colors.line || 'rgba(19, 32, 25, 0.08)';
  const glassBorder = colors.glassBorder || borderLine;

  return (
    <>
      <View style={s.hero}>
        <View
          accessible={false}
          style={{
            position: 'absolute',
            right: -40,
            top: -50,
            width: 190,
            height: 190,
            borderRadius: 95,
            backgroundColor: 'rgba(110, 231, 183, 0.12)',
          }}
        />
        <Text style={s.heroTitle}>{strings.heroHeadline}</Text>
        <Text style={s.heroBody}>
          Take or upload a plant leaf or fruit photo for instant disease detection, animated care video clips, and treatment steps.
        </Text>
        <View style={{ paddingTop: 4, alignSelf: 'flex-start' }}>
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
        style={[
          s.card,
          {
            flexDirection: 'row',
            alignItems: 'center',
            paddingVertical: 14,
            paddingHorizontal: 16,
            gap: 12,
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => j.navigate('plants')}
          style={{ flex: 1, alignItems: 'center', gap: 2 }}
        >
          <Text style={{ fontSize: 22, fontWeight: '700', color: colors.ink }}>{j.plants.length}</Text>
          <Text style={s.muted}>My Plants</Text>
        </Pressable>
        <View style={{ width: 1, height: 30, backgroundColor: borderLine }} />
        <Pressable
          accessibilityRole="button"
          onPress={() => (j.selected ? void j.openHistory('history') : j.navigate('plants'))}
          style={{ flex: 1, alignItems: 'center', gap: 2 }}
        >
          <Text style={{ fontSize: 22, fontWeight: '700', color: colors.ink }}>{all.length}</Text>
          <Text style={s.muted}>Saved Scans</Text>
        </Pressable>
        {j.selected && (
          <>
            <View style={{ width: 1, height: 30, backgroundColor: borderLine }} />
            <Pressable
              accessibilityRole="button"
              onPress={() => void j.openHistory('dashboard')}
              style={{ flex: 1.25, alignItems: 'center', gap: 2 }}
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
            backgroundColor: colors.amberPaper || '#FEF4E6',
            borderRadius: 16,
            padding: 15,
            gap: 8,
            borderWidth: 1,
            borderColor: colors.amberBorder || '#F5D5A6',
          }}
        >
          <Text style={[s.eyebrow, { color: colors.amber || '#9A5B13' }]}>Follow-up check due</Text>
          <Text style={s.body}>{reminder.message}</Text>
          <View style={{ alignSelf: 'flex-start' }}>
            <Button
              title="Rescan leaf now"
              compact
              disabled={j.busy || !online}
              onPress={() => j.startScan(j.selected || undefined)}
            />
          </View>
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
        <View style={isWideGrid ? { flexDirection: 'row', flexWrap: 'wrap', gap: 14 } : { gap: 12 }}>
          {all.slice(0, 3).map(o => (
            <View key={o.id} style={isWideGrid ? { width: '48.5%' } : undefined}>
              <ObservationCard
                observation={o}
                plant={j.plants.find(p => p.id === o.plant_id)}
                compact
              />
            </View>
          ))}
        </View>
        {!all.length && (
          <View style={[s.card, { backgroundColor: cardSurface, borderColor: glassBorder }]}>
            <Text style={s.muted}>No plant scans yet. Tap Scan Plant above to check your first leaf or fruit.</Text>
          </View>
        )}
      </View>

      <View style={{ paddingHorizontal: 4, gap: 6 }}>
        <Text style={s.muted}>{j.health?.analysis_message || 'Connect to the backend to check analysis availability.'}</Text>
        <Pressable
          accessibilityRole="button"
          disabled={j.busy}
          onPress={() => void j.refresh()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}
        >
          <Icon name="refresh" size={14} color={colors.green} />
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: colors.green }}>Refresh connection</Text>
        </Pressable>
      </View>
    </>
  );
}
