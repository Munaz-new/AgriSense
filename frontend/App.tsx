import React, { useEffect, useRef, useState } from 'react';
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
import { GUIDE_LANGUAGES, getAppStrings } from './src/treatmentGuidance';
import { s, colors } from './src/theme';

export default function App() {
  const j = useJournal();
  const scroll = useRef<ScrollView>(null);
  const { width } = useWindowDimensions();
  const isWide = width >= 620;
  const isCompact = width < 430;
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const strings = getAppStrings(j.language);
  const activeLangItem = GUIDE_LANGUAGES.find(item => item.code === j.language) || GUIDE_LANGUAGES[0];
  useEffect(() => {
    if (typeof document !== 'undefined' && document.head && !document.head.querySelector('meta[name="referrer"]')) {
      const meta = document.createElement('meta');
      meta.name = 'referrer';
      meta.content = 'no-referrer';
      document.head.appendChild(meta);
    }
  }, []);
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
          <View style={[s.header, isWide && { paddingHorizontal: 24, paddingVertical: 14 }]}>
            <View style={s.brandMark}>
              <Icon name="plants" size={20} color="#FFFFFF" active />
            </View>
            <View style={{ gap: 1 }}>
              <Text style={s.brand}>AgriSense</Text>
              {!isCompact && <Text style={[s.eyebrow, { fontSize: 10 }]}>Plant journal</Text>}
            </View>
            <View style={s.flex} />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Switch app language"
              onPress={() => setLangMenuOpen(!langMenuOpen)}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: langMenuOpen ? colors.pale : '#F3F6F3',
                  paddingHorizontal: isCompact ? 8 : 10,
                  paddingVertical: 6,
                  borderRadius: 9999,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.ink }}>
                🌐 {isCompact ? activeLangItem.code.toUpperCase() : activeLangItem.label}
              </Text>
            </Pressable>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                backgroundColor: online ? '#EAF5ED' : '#EEF2EE',
                paddingHorizontal: 11,
                paddingVertical: 6,
                borderRadius: 9999,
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
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: online ? colors.green : colors.muted }}>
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
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 12,
                    opacity: j.busy || !online ? 0.45 : pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Icon name="scan" variant="dashboard" size={15} color="#FFF" />
                <Text style={{ color: '#FFF', fontSize: 12.5, fontWeight: '700' }}>{strings.quickScanTop}</Text>
              </Pressable>
            )}
          </View>

          {langMenuOpen && (
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderBottomWidth: 1,
                borderColor: colors.line,
                paddingHorizontal: 24,
                paddingVertical: 10,
                flexDirection: 'row',
                flexWrap: 'wrap',
                gap: 8,
              }}
            >
              {GUIDE_LANGUAGES.map(item => {
                const active = j.language === item.code;
                return (
                  <Pressable
                    key={item.code}
                    accessibilityRole="button"
                    onPress={() => {
                      j.changeLanguage(item.code);
                      setLangMenuOpen(false);
                    }}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 6,
                      borderRadius: 10,
                      backgroundColor: active ? colors.green : '#F3F6F3',
                    }}
                  >
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: active ? '#FFFFFF' : colors.ink }}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <ScrollView
            ref={scroll}
            style={{ flex: 1 }}
            contentContainerStyle={[s.page, isWide && { paddingHorizontal: 32, paddingTop: 28, paddingBottom: 42, gap: 22 }]}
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
                <Title title={strings.resultTitle} subtitle={strings.resultSubtitle} />
                <ObservationCard
                  observation={j.result}
                  plant={j.selected}
                  language={j.language}
                  onChangeLanguage={j.changeLanguage}
                />
                {j.hasLastScannedImage() && j.result.analysis_status === 'completed' && (
                  <View style={[s.card, { backgroundColor: '#FAFBF9', gap: 10 }]}>
                    <Text style={s.label}>{strings.wrongCropLabel}</Text>
                    <View style={s.wrap}>
                      {[
                        { label: 'Apple (Leaf)', mode: 'leaf' as const, crop: 'apple' },
                        { label: 'Apple (Fruit)', mode: 'fruit' as const, crop: 'apple' },
                        { label: 'Tomato (Leaf)', mode: 'leaf' as const, crop: 'tomato' },
                        { label: 'Grape (Leaf)', mode: 'leaf' as const, crop: 'grape' },
                        { label: 'Grape (Fruit)', mode: 'fruit' as const, crop: 'grape' },
                        { label: 'Strawberry (Leaf)', mode: 'leaf' as const, crop: 'strawberry' },
                        { label: 'Orange (Fruit)', mode: 'fruit' as const, crop: 'orange' },
                      ].map(opt => (
                        <Button
                          key={`${opt.mode}:${opt.crop}`}
                          title={opt.label}
                          secondary
                          compact
                          disabled={j.busy}
                          onPress={() => void j.reclassifyResult(opt.mode, opt.crop)}
                        />
                      ))}
                    </View>
                  </View>
                )}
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
                      title={strings.healthDashboardBtn}
                      disabled={j.busy}
                      onPress={() => void j.openHistory('dashboard')}
                    />
                  </View>
                  <View style={width >= 480 ? s.flex : undefined}>
                    <Button
                      title={strings.viewHistoryBtn}
                      secondary
                      disabled={j.busy}
                      onPress={() => void j.openHistory('history')}
                    />
                  </View>
                </View>
                <Button
                  title={strings.scanAnotherBtn}
                  secondary
                  icon="scan"
                  iconVariant="dashboard"
                  disabled={j.busy}
                  onPress={() => j.startScan()}
                />
              </>
            )}
          </ScrollView>

          <BottomNav screen={j.screen} onNavigate={navigate} busy={j.busy} language={j.language} />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
