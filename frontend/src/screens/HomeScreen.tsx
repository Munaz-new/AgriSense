import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { colors as fallbackColors, s as fallbackStyles, useTheme } from '../theme';
import { Button } from '../components/UI';
import { Icon, ScanStepIllustration } from '../components/Icon';
import { ObservationCard } from '../components/ObservationCard';
import { followUpCareReminder } from '../recordState';

export function HomeScreen({ j }: { j: Journal }) {
  const { width } = useWindowDimensions();
  const isWideGrid = width >= 760;
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  const isDark = theme?.isDark || false;

  const all = React.useMemo(
    () =>
      Object.values(j.records)
        .flat()
        .sort((a, b) => (b.observed_at || b.created_at).localeCompare(a.observed_at || a.created_at)),
    [j.records],
  );
  const selectedRecords = j.selected ? j.records[j.selected.id] : undefined;
  const reminder = React.useMemo(() => followUpCareReminder(selectedRecords), [selectedRecords]);
  const online = Boolean(j.health?.capabilities.record_only);

  const cardSurface = colors.cardSurface || '#FFFFFF';
  const borderLine = colors.line || 'rgba(16, 61, 43, 0.10)';
  const forestColor = isDark ? colors.green : (colors.forest || '#103D2B');
  const botanicalColor = isDark ? '#469E73' : (colors.botanical || '#28664A');
  const leafColor = colors.pale || colors.leaf || '#DAEDC5';
  const stepCardFill = colors.glassStrong || '#FFFFFF';
  const stepSize = width >= 540 ? 84 : width >= 400 ? 76 : 66;
  const arrowPadTop = Math.round(stepSize / 2) - 8;

  return (
    <>
      <View style={[s.card, { padding: 20, gap: 18 }]}>
        <View style={{ gap: 4 }}>
          <Text accessibilityRole="header" style={[s.heading, { fontSize: 19, lineHeight: 25 }]}>
            Check your plant.
          </Text>
          <Text style={s.muted}>Follow three simple steps for instant screening and care advice</Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 6,
            paddingVertical: 4,
          }}
        >
          <View style={{ flex: 1, alignItems: 'center', gap: 10 }}>
            {ScanStepIllustration ? (
              <ScanStepIllustration
                step="photo"
                forestColor={forestColor}
                botanicalColor={botanicalColor}
                leafColor={leafColor}
                cardColor={stepCardFill}
                size={stepSize}
              />
            ) : null}
            <Text style={[s.label, { fontSize: 13.5, lineHeight: 18, textAlign: 'center', minHeight: 36 }]}>
              Take a photo
            </Text>
          </View>

          <View style={{ paddingTop: arrowPadTop, opacity: 0.48 }}>
            <Icon name="arrow" size={16} color={colors.muted} />
          </View>

          <View style={{ flex: 1, alignItems: 'center', gap: 10 }}>
            {ScanStepIllustration ? (
              <ScanStepIllustration
                step="results"
                forestColor={forestColor}
                botanicalColor={botanicalColor}
                leafColor={leafColor}
                cardColor={stepCardFill}
                size={stepSize}
              />
            ) : null}
            <Text style={[s.label, { fontSize: 13.5, lineHeight: 18, textAlign: 'center', minHeight: 36 }]}>
              See results
            </Text>
          </View>

          <View style={{ paddingTop: arrowPadTop, opacity: 0.48 }}>
            <Icon name="arrow" size={16} color={colors.muted} />
          </View>

          <View style={{ flex: 1, alignItems: 'center', gap: 10 }}>
            {ScanStepIllustration ? (
              <ScanStepIllustration
                step="care"
                forestColor={forestColor}
                botanicalColor={botanicalColor}
                leafColor={leafColor}
                cardColor={stepCardFill}
                size={stepSize}
              />
            ) : null}
            <Text style={[s.label, { fontSize: 13.5, lineHeight: 18, textAlign: 'center', minHeight: 36 }]}>
              Get care guidance
            </Text>
          </View>
        </View>

        <Button
          title="Take a photo"
          accessibilityLabel="Take a photo to scan a plant"
          icon="scan"
          iconVariant="dashboard"
          disabled={j.busy || !online}
          onPress={() => j.startScan()}
        />
      </View>

      <View style={[s.card, { padding: 16, gap: 14 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`My Plants: ${j.plants.length}`}
            onPress={() => j.navigate('plants')}
            style={({ pressed }) => [
              {
                flex: 1,
                minHeight: 68,
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: 14,
                backgroundColor: colors.surfaceSoft || '#EDF3E7',
                paddingVertical: 10,
                paddingHorizontal: 12,
                gap: 2,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={{ fontSize: 25, fontWeight: '800', color: colors.ink }}>{j.plants.length}</Text>
            <Text style={[s.muted, { fontWeight: '600' }]}>My Plants</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Saved Scans: ${all.length}`}
            onPress={() => (j.selected ? void j.openHistory('history') : j.navigate('plants'))}
            style={({ pressed }) => [
              {
                flex: 1,
                minHeight: 68,
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: 14,
                backgroundColor: colors.surfaceSoft || '#EDF3E7',
                paddingVertical: 10,
                paddingHorizontal: 12,
                gap: 2,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Text style={{ fontSize: 25, fontWeight: '800', color: colors.ink }}>{all.length}</Text>
            <Text style={[s.muted, { fontWeight: '600' }]}>Saved Scans</Text>
          </Pressable>
        </View>

        {j.selected && (
          <>
            <View style={s.divider} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open Health Dashboard for ${j.selected.name}`}
              onPress={() => void j.openHistory('dashboard')}
              style={({ pressed }) => [
                {
                  minHeight: 48,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  paddingHorizontal: 4,
                  opacity: pressed ? 0.82 : 1,
                },
              ]}
            >
              <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
                <Text style={s.eyebrow}>Active garden plant</Text>
                <Text style={[s.heading, { fontSize: 16.5 }]} numberOfLines={2}>
                  {j.selected.name}
                </Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 6,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderRadius: 999,
                  backgroundColor: colors.pale || '#DAEDC5',
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: colors.green }}>Dashboard</Text>
                <Icon name="arrow" size={14} color={colors.green} />
              </View>
            </Pressable>
          </>
        )}
      </View>

      {reminder?.due && (
        <View
          style={{
            backgroundColor: colors.amberPaper || '#FDF3E3',
            borderRadius: 18,
            padding: 16,
            gap: 10,
            borderWidth: 1,
            borderColor: colors.amberBorder || '#EFC98E',
          }}
        >
          <Text style={[s.eyebrow, { color: colors.amber || '#8C4E08' }]}>Follow-up check due</Text>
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
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="See all observation history"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => void j.openHistory('history')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40, justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 14, fontWeight: '700', color: colors.green }}>See all</Text>
              <Icon name="arrow" size={14} color={colors.green} />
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
          <View style={[s.card, { backgroundColor: cardSurface, borderColor: borderLine }]}>
            <Text style={s.body}>No plant scans yet. Tap Take a photo above to check your first leaf or fruit.</Text>
          </View>
        )}
      </View>

      <View style={{ paddingHorizontal: 4, gap: 6 }}>
        <Text style={s.muted}>{j.health?.analysis_message || 'Connect to the backend to check analysis availability.'}</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Refresh connection status"
          disabled={j.busy}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          onPress={() => void j.refresh()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 44 }}
        >
          <Icon name="refresh" size={15} color={colors.green} />
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.green }}>Refresh connection</Text>
        </Pressable>
      </View>
    </>
  );
}
