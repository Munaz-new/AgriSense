import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useJournal } from './src/hooks/useJournal';
import { BottomNav, Screen } from './src/navigation/BottomNav';
import { HomeScreen } from './src/screens/HomeScreen';
import { PlantsScreen } from './src/screens/PlantsScreen';
import { ScanScreen } from './src/screens/ScanScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { HealthScreen } from './src/screens/HealthScreen';
import { MoreScreen } from './src/screens/MoreScreen';
import { ObservationCard } from './src/components/ObservationCard';
import { DashboardTable } from './src/components/DashboardTable';
import { Button, Title } from './src/components/UI';
import { Icon } from './src/components/Icon';
import { s, colors } from './src/theme';

export default function App() {
  const j = useJournal();
  const scroll = useRef<ScrollView>(null);
  const { width } = useWindowDimensions();
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [j.screen]);

  function navigate(screen: Screen) {
    if (screen === 'history' && j.selected) void j.openHistory('history');
    else j.navigate(screen);
  }

  const online = Boolean(j.health?.capabilities.record_only);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.safe}>
        <StatusBar style="dark" />
        <View style={s.shell}>
          <View style={s.header}>
            <View style={s.brandMark}>
              <Icon name="plants" size={22} />
            </View>
            <View style={{ gap: 1 }}>
              <Text style={s.brand}>AgriSense</Text>
              {width >= 360 && <Text style={[s.eyebrow, { fontSize: 10 }]}>Plant journal</Text>}
            </View>
            <View style={s.flex} />
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: online ? colors.pale : '#EEF2EE',
                paddingHorizontal: 10,
                paddingVertical: 5,
                borderRadius: 9999,
                borderWidth: 1,
                borderColor: online ? '#CBE0D2' : colors.line,
              }}
            >
              <View
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 4,
                  backgroundColor: online ? '#15803D' : colors.muted,
                }}
              />
              <Text style={{ fontSize: 11, fontWeight: '700', color: online ? colors.green : colors.muted }}>
                {online ? 'AI Ready' : 'Offline'}
              </Text>
            </View>
            {width >= 480 && j.screen !== 'scan' && (
              <Pressable
                accessibilityRole="button"
                disabled={j.busy || !online}
                onPress={() => j.startScan()}
                style={({ pressed }) => [
                  {
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    backgroundColor: colors.green,
                    paddingHorizontal: 13,
                    paddingVertical: 8,
                    borderRadius: 9999,
                    opacity: j.busy || !online ? 0.45 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Icon name="scan" variant="dashboard" size={14} color="#FFF" />
                <Text style={{ color: '#FFF', fontSize: 12, fontWeight: '700' }}>Quick Scan</Text>
              </Pressable>
            )}
          </View>

          <ScrollView
            ref={scroll}
            style={{ flex: 1 }}
            contentContainerStyle={[s.page, width >= 620 && { paddingHorizontal: 32 }]}
            keyboardShouldPersistTaps="handled"
          >
            {j.error ? (
              <View style={s.section}>
                <Text accessibilityRole="alert" style={s.error}>
                  {j.error}
                </Text>
                {!j.health && (
                  <Button title="Reconnect" secondary disabled={j.busy} onPress={() => void j.refresh()} />
                )}
              </View>
            ) : null}

            {j.busy && (
              <View
                accessibilityLiveRegion="polite"
                style={[
                  s.row,
                  {
                    justifyContent: 'center',
                    paddingVertical: 9,
                    paddingHorizontal: 14,
                    backgroundColor: colors.pale,
                    borderRadius: 9999,
                    alignSelf: 'center',
                  },
                ]}
              >
                <ActivityIndicator accessibilityLabel="Loading" color={colors.green} size="small" />
                <Text style={[s.muted, { color: colors.green, fontWeight: '600' }]}>Updating your garden…</Text>
              </View>
            )}

            {j.pendingId && j.screen !== 'scan' && (
              <Button title="Return to pending record" disabled={j.busy} onPress={() => j.navigate('scan')} />
            )}

            {j.screen === 'home' && <HomeScreen j={j} />}
            {j.screen === 'plants' && <PlantsScreen j={j} />}
            {j.screen === 'scan' && <ScanScreen j={j} />}
            {j.screen === 'history' && <HistoryScreen j={j} />}
            {j.screen === 'dashboard' && <HealthScreen j={j} />}
            {j.screen === 'more' && <MoreScreen j={j} />}

            {j.screen === 'result' && j.result && (
              <>
                <Title title="Observation saved" subtitle="Your photo, diagnosis summary, and treatment clip are ready." />
                <ObservationCard observation={j.result} plant={j.selected} />
                <DashboardTable
                  plant={j.selected}
                  observations={
                    j.observations.length
                      ? j.observations
                      : j.selected && j.records[j.selected.id]?.length
                        ? j.records[j.selected.id]
                        : [j.result]
                  }
                />
                <View style={width >= 480 ? s.row : s.section}>
                  <View style={width >= 480 ? s.flex : undefined}>
                    <Button
                      title="Health dashboard"
                      disabled={j.busy}
                      onPress={() => void j.openHistory('dashboard')}
                    />
                  </View>
                  <View style={width >= 480 ? s.flex : undefined}>
                    <Button
                      title="View plant history"
                      secondary
                      disabled={j.busy}
                      onPress={() => void j.openHistory('history')}
                    />
                  </View>
                </View>
                <Button
                  title="Scan another leaf or fruit"
                  secondary
                  icon="scan"
                  iconVariant="dashboard"
                  disabled={j.busy}
                  onPress={() => j.startScan()}
                />
              </>
            )}
          </ScrollView>

          <BottomNav screen={j.screen} onNavigate={navigate} busy={j.busy} />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
