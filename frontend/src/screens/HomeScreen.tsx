import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { colors as fallbackColors, s as fallbackStyles, useTheme } from '../theme';
import { Button } from '../components/UI';
import { Icon, ScanStepIllustration } from '../components/Icon';
import { ObservationCard } from '../components/ObservationCard';
import { followUpCareReminder } from '../recordState';
import { getAppStrings } from '../treatmentGuidance';

export function HomeScreen({ j }: { j: Journal }) {
  const { width } = useWindowDimensions();
  const isWideGrid = width >= 720;
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  const isDark = theme?.isDark || false;
  const reduceMotion = theme?.reduceMotion || false;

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
  const strings = getAppStrings(j.language || 'en');

  const cardSurface = colors.cardSurface || '#FFFFFF';
  const borderLine = colors.line || '#E0E0E0';
  const forestColor = colors.green || '#0066CC';
  const botanicalColor = colors.green || '#0066CC';
  const leafColor = colors.pale || colors.leaf || '#E8F2FC';
  const stepBorderColor = colors.stepBorder || (isDark ? 'rgba(82, 174, 255, 0.24)' : 'rgba(0, 102, 204, 0.14)');
  const stepCardFill = colors.glassStrong || '#FFFFFF';
  const stepSize = width >= 540 ? 64 : width >= 400 ? 58 : 54;
  const arrowPadTop = Math.round(stepSize / 2) - 8;

  const visibleRecent = all.slice(0, isWideGrid ? 4 : 3);
  const recentRows = React.useMemo(() => {
    if (!isWideGrid) return [];
    const pairs: typeof visibleRecent[] = [];
    for (let i = 0; i < visibleRecent.length; i += 2) {
      pairs.push(visibleRecent.slice(i, i + 2));
    }
    return pairs;
  }, [isWideGrid, visibleRecent]);

  return (
    <>
      <View style={[s.card, { padding: isWideGrid ? 22 : 18, gap: isWideGrid ? 14 : 13 }]}>
        <View style={{ gap: 3 }}>
          <Text accessibilityRole="header" style={[s.heading, { fontSize: isWideGrid ? 24 : 21, lineHeight: 28, letterSpacing: -0.32 }]}>
            {strings.checkPlantTitle}
          </Text>
          <Text style={s.muted}>{strings.checkPlantSub}</Text>
        </View>

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-start',
            justifyContent: 'space-between',
            gap: 6,
          }}
        >
          <View style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            {ScanStepIllustration ? (
              <ScanStepIllustration
                step="photo"
                forestColor={forestColor}
                botanicalColor={botanicalColor}
                leafColor={leafColor}
                borderColor={stepBorderColor}
                cardColor={stepCardFill}
                size={stepSize}
              />
            ) : null}
            <Text style={[s.label, { fontSize: 13.5, lineHeight: 18, textAlign: 'center', minHeight: isWideGrid ? 20 : 32 }]}>
              {strings.stepPhotoLabel}
            </Text>
          </View>

          <View style={{ paddingTop: arrowPadTop, opacity: 0.45 }}>
            <Icon name="arrow" size={16} color={colors.muted} />
          </View>

          <View style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            {ScanStepIllustration ? (
              <ScanStepIllustration
                step="results"
                forestColor={forestColor}
                botanicalColor={botanicalColor}
                leafColor={leafColor}
                borderColor={stepBorderColor}
                cardColor={stepCardFill}
                size={stepSize}
              />
            ) : null}
            <Text style={[s.label, { fontSize: 13.5, lineHeight: 18, textAlign: 'center', minHeight: isWideGrid ? 20 : 32 }]}>
              {strings.stepResultsLabel}
            </Text>
          </View>

          <View style={{ paddingTop: arrowPadTop, opacity: 0.45 }}>
            <Icon name="arrow" size={16} color={colors.muted} />
          </View>

          <View style={{ flex: 1, alignItems: 'center', gap: 8 }}>
            {ScanStepIllustration ? (
              <ScanStepIllustration
                step="care"
                forestColor={forestColor}
                botanicalColor={botanicalColor}
                leafColor={leafColor}
                borderColor={stepBorderColor}
                cardColor={stepCardFill}
                size={stepSize}
              />
            ) : null}
            <Text style={[s.label, { fontSize: 13.5, lineHeight: 18, textAlign: 'center', minHeight: isWideGrid ? 20 : 32 }]}>
              {strings.stepCareLabel}
            </Text>
          </View>
        </View>

        <View style={isWideGrid ? { maxWidth: 380, width: '100%', alignSelf: 'center' } : undefined}>
          <Button
            title={strings.stepPhotoLabel}
            accessibilityLabel="Take a photo to scan a plant"
            icon="camera"
            iconVariant="dashboard"
            disabled={j.busy || !online}
            onPress={() => j.startScan()}
          />
        </View>
      </View>

      <View style={[s.card, { padding: 18, gap: 14 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'stretch', gap: 12, flexWrap: 'wrap' }}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`My Plants: ${j.plants.length}`}
            onPress={() => j.navigate('plants')}
            style={({ pressed }) => [
              {
                flex: 1,
                minWidth: 125,
                minHeight: 74,
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: borderLine,
                backgroundColor: colors.surfaceSoft || '#FAFAFC',
                paddingVertical: 12,
                paddingHorizontal: 12,
                gap: 2,
                opacity: pressed ? 0.88 : 1,
                ...(pressed && !reduceMotion ? { transform: [{ scale: 0.95 }] } : {}),
              },
            ]}
          >
            <Text style={{ fontSize: 28, fontWeight: '600', letterSpacing: -0.374, color: colors.ink }}>{j.plants.length}</Text>
            <Text style={[s.muted, { fontWeight: '600' }]}>{strings.myPlantsLabel}</Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Saved Scans: ${all.length}`}
            onPress={() => (j.selected ? void j.openHistory('history') : j.navigate('plants'))}
            style={({ pressed }) => [
              {
                flex: 1,
                minWidth: 125,
                minHeight: 74,
                justifyContent: 'center',
                alignItems: 'center',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: borderLine,
                backgroundColor: colors.surfaceSoft || '#FAFAFC',
                paddingVertical: 12,
                paddingHorizontal: 12,
                gap: 2,
                opacity: pressed ? 0.88 : 1,
                ...(pressed && !reduceMotion ? { transform: [{ scale: 0.95 }] } : {}),
              },
            ]}
          >
            <Text style={{ fontSize: 28, fontWeight: '600', letterSpacing: -0.374, color: colors.ink }}>{all.length}</Text>
            <Text style={[s.muted, { fontWeight: '600' }]}>{strings.savedScansLabel}</Text>
          </Pressable>

          {isWideGrid && j.selected && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Open Health Dashboard for ${j.selected.name}`}
              onPress={() => void j.openHistory('dashboard')}
              style={({ pressed }) => [
                {
                  flex: 1.7,
                  minWidth: 230,
                  minHeight: 74,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: borderLine,
                  backgroundColor: colors.surfaceSoft || '#FAFAFC',
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  opacity: pressed ? 0.88 : 1,
                  ...(pressed && !reduceMotion ? { transform: [{ scale: 0.97 }] } : {}),
                },
              ]}
            >
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text style={s.eyebrow}>Active garden plant</Text>
                <Text style={[s.heading, { fontSize: 17, lineHeight: 22 }]} numberOfLines={1}>
                  {j.selected.name}
                </Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 9999,
                  backgroundColor: colors.pale || '#E8F2FC',
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.green }}>{strings.dashboardBtn}</Text>
                <Icon name="arrow" size={14} color={colors.green} />
              </View>
            </Pressable>
          )}
        </View>

        {!isWideGrid && j.selected && (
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
                <Text style={[s.heading, { fontSize: 17 }]} numberOfLines={2}>
                  {j.selected.name}
                </Text>
              </View>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 9999,
                  backgroundColor: colors.pale || '#E8F2FC',
                }}
              >
                <Text style={{ fontSize: 13, fontWeight: '600', color: colors.green }}>{strings.dashboardBtn}</Text>
                <Icon name="arrow" size={14} color={colors.green} />
              </View>
            </Pressable>
          </>
        )}
      </View>

      {reminder?.due && (
        <View
          style={{
            backgroundColor: colors.amberPaper || '#FFF6EB',
            borderRadius: 18,
            padding: 18,
            gap: 10,
            borderWidth: 1,
            borderColor: colors.amberBorder || '#E8C597',
          }}
        >
          <Text style={[s.eyebrow, { color: colors.amber || '#9A4B00' }]}>Follow-up check due</Text>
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
          <Text style={s.heading}>{strings.recentScansTitle}</Text>
          {j.selected && all.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="See all observation history"
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={() => void j.openHistory('history')}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 40, justifyContent: 'center' }}
            >
              <Text style={{ fontSize: 14, fontWeight: '600', color: colors.green }}>{strings.seeAllLabel}</Text>
              <Icon name="arrow" size={14} color={colors.green} />
            </Pressable>
          )}
        </View>

        {isWideGrid ? (
          <View style={{ gap: 14 }}>
            {recentRows.map((pair, rowIdx) => (
              <View key={`row-${rowIdx}`} style={{ flexDirection: 'row', gap: 14, alignItems: 'stretch' }}>
                {pair.map(o => {
                  const targetPlant = j.plants.find(p => p.id === o.plant_id);
                  return (
                    <View key={o.id} style={{ flex: 1, minWidth: 0 }}>
                      <ObservationCard
                        observation={o}
                        plant={targetPlant}
                        compact
                        onPress={targetPlant ? () => void j.openHistory('history', targetPlant) : undefined}
                      />
                    </View>
                  );
                })}
                {pair.length === 1 && <View style={{ flex: 1, minWidth: 0 }} />}
              </View>
            ))}
          </View>
        ) : (
          <View style={{ gap: 12 }}>
            {visibleRecent.map(o => {
              const targetPlant = j.plants.find(p => p.id === o.plant_id);
              return (
                <ObservationCard
                  key={o.id}
                  observation={o}
                  plant={targetPlant}
                  compact
                  onPress={targetPlant ? () => void j.openHistory('history', targetPlant) : undefined}
                />
              );
            })}
          </View>
        )}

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
          <Text style={{ fontSize: 14, fontWeight: '600', color: colors.green }}>Refresh connection</Text>
        </Pressable>
      </View>
    </>
  );
}
