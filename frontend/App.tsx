import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useJournal } from './src/hooks/useJournal';
import { BottomNav, DesktopSideNav, Screen } from './src/navigation/BottomNav';
import { HomeScreen } from './src/screens/HomeScreen';
import { PlantsScreen } from './src/screens/PlantsScreen';
import { ScanScreen } from './src/screens/ScanScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { HealthScreen } from './src/screens/HealthScreen';
import { MoreScreen } from './src/screens/MoreScreen';
import { ObservationCard } from './src/components/ObservationCard';
import { DashboardTable } from './src/components/DashboardTable';
import { AnimatedEntrance, BrandLogo, Button, GlassCard, ThemePillToggle, Title } from './src/components/UI';
import { Icon } from './src/components/Icon';
import { GUIDE_LANGUAGES, getAppStrings } from './src/treatmentGuidance';
import { ThemeProvider, getElevation1, getElevation2, useTheme } from './src/theme';

function AgriSenseShell() {
  const j = useJournal();
  const { palette: colors, s, isDark } = useTheme();
  const scroll = useRef<ScrollView>(null);
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;
  const isWide = width >= 620;
  const isCompact = width < 430;
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [reclassifyOpen, setReclassifyOpen] = useState(false);
  const strings = getAppStrings(j.language);
  const activeLangItem = GUIDE_LANGUAGES.find(item => item.code === j.language) || GUIDE_LANGUAGES[0];

  useEffect(() => {
    if (typeof document !== 'undefined' && document.head) {
      if (!document.head.querySelector('meta[name="referrer"]')) {
        const meta = document.createElement('meta');
        meta.name = 'referrer';
        meta.content = 'no-referrer';
        document.head.appendChild(meta);
      }
      let styleEl = document.getElementById('agrisense-web-polish') as HTMLStyleElement | null;
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'agrisense-web-polish';
        document.head.appendChild(styleEl);
      }
      const thumbIdle = isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(29, 29, 31, 0.22)';
      const thumbHover = isDark ? 'rgba(255, 255, 255, 0.42)' : 'rgba(29, 29, 31, 0.42)';
      const focusRingColor = colors.green;
      styleEl.textContent = `
          * {
            scrollbar-width: thin;
            scrollbar-color: ${thumbIdle} transparent;
          }
          ::-webkit-scrollbar {
            width: 8px;
            height: 8px;
          }
          ::-webkit-scrollbar-track {
            background: transparent;
          }
          ::-webkit-scrollbar-thumb {
            background: ${thumbIdle};
            border-radius: 999px;
            border: 2px solid transparent;
            background-clip: content-box;
          }
          ::-webkit-scrollbar-thumb:hover {
            background: ${thumbHover};
            border: 2px solid transparent;
            background-clip: content-box;
          }
          [role="button"]:focus:not(:focus-visible),
          [role="tab"]:focus:not(:focus-visible),
          [role="checkbox"]:focus:not(:focus-visible),
          [role="radio"]:focus:not(:focus-visible),
          [role="link"]:focus:not(:focus-visible),
          button:focus:not(:focus-visible) {
            outline: none !important;
          }
          [role="button"]:focus-visible,
          [role="tab"]:focus-visible,
          [role="checkbox"]:focus-visible,
          [role="radio"]:focus-visible,
          [role="link"]:focus-visible,
          button:focus-visible {
            outline: 2px solid ${focusRingColor} !important;
            outline-offset: 2px;
          }
        `;
    }
  }, [isDark, colors.green]);

  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [j.screen]);

  function navigate(screen: Screen) {
    if (screen === 'history' && j.selected) void j.openHistory('history');
    else j.navigate(screen);
  }

  const online = Boolean(j.health?.capabilities.record_only);
  const screenTitleMap: Record<Screen, string> = {
    home: 'Home Overview',
    plants: 'My Plants',
    scan: 'Plant Scanner',
    history: 'Observation History',
    dashboard: 'Health Dashboard',
    result: 'Diagnostic Result',
    more: 'Settings & Info',
  };

  const languageTray = langMenuOpen && (
    <View
      style={{
        backgroundColor: colors.navBg,
        borderBottomWidth: 1,
        borderColor: colors.line,
        paddingHorizontal: 20,
        paddingVertical: 10,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
        ...getElevation2(isDark),
      }}
    >
      {GUIDE_LANGUAGES.map(item => {
        const active = j.language === item.code;
        return (
          <Pressable
            key={item.code}
            accessibilityRole="button"
            accessibilityLabel={`Switch language to ${item.label}`}
            accessibilityState={{ selected: active }}
            onPress={() => {
              j.changeLanguage(item.code);
              setLangMenuOpen(false);
            }}
            style={{
              minHeight: 44,
              justifyContent: 'center',
              paddingHorizontal: 14,
              paddingVertical: 8,
              borderRadius: 12,
              borderWidth: 1,
              borderColor: active ? colors.green : colors.line,
              backgroundColor: active ? colors.greenBright : colors.pillBg,
            }}
          >
            <Text style={{ fontSize: 13.5, fontWeight: '700', color: active ? '#FFFFFF' : colors.ink }}>
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );

  const mainScroll = (
    <ScrollView
      ref={scroll}
      style={{ flex: 1 }}
      contentContainerStyle={[
        s.page,
        isWide && { paddingHorizontal: isDesktop ? 32 : 24, paddingTop: 26, paddingBottom: 44, gap: 18 },
        !isDesktop && { paddingBottom: 24 },
        isDesktop && { maxWidth: 960, width: '100%', alignSelf: 'center' },
      ]}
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
              borderWidth: 1,
              borderColor: colors.glassBorder,
              alignSelf: 'center',
              ...getElevation1(isDark),
            },
          ]}
        >
          <ActivityIndicator accessibilityLabel="Loading" color={colors.green} size="small" />
          <Text style={[s.muted, { color: colors.green, fontWeight: '700' }]}>Updating your garden…</Text>
        </View>
      )}

      {j.pendingId && j.screen !== 'scan' && (
        <Button title="Return to pending record" disabled={j.busy} onPress={() => j.navigate('scan')} />
      )}

      <AnimatedEntrance key={j.screen}>
        <View style={s.section}>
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
                <GlassCard variant="soft">
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ expanded: reclassifyOpen }}
                    onPress={() => setReclassifyOpen(!reclassifyOpen)}
                    style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
                  >
                    <Text style={[s.label, { flex: 1 }]}>{strings.wrongCropLabel}</Text>
                    <View style={{ transform: [{ rotate: reclassifyOpen ? '90deg' : '0deg' }] }}>
                      <Icon name="arrow" size={14} color={colors.muted} />
                    </View>
                  </Pressable>
                  {reclassifyOpen && (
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
                  )}
                </GlassCard>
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
        </View>
      </AnimatedEntrance>
    </ScrollView>
  );

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={s.safe}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {isDesktop ? (
        <View style={s.desktopShell}>
          <DesktopSideNav
            screen={j.screen}
            onNavigate={navigate}
            busy={j.busy}
            language={j.language}
            online={online}
            langMenuOpen={langMenuOpen}
            onToggleLangMenu={() => setLangMenuOpen(!langMenuOpen)}
          />
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={[s.header, { justifyContent: 'space-between', paddingHorizontal: 32, paddingVertical: 14 }]}>
              <View style={s.row}>
                <Text style={[s.heading, { fontSize: 16 }]}>{screenTitleMap[j.screen]}</Text>
                {j.selected && (
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      paddingHorizontal: 11,
                      paddingVertical: 4,
                      borderRadius: 999,
                      backgroundColor: colors.pale,
                      borderWidth: 1,
                      borderColor: colors.line,
                    }}
                  >
                    <Icon name="plants" size={13} color={colors.green} active />
                    <Text style={{ fontSize: 12, fontWeight: '700', color: colors.green }}>
                      {j.selected.name}
                    </Text>
                  </View>
                )}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: online ? '#28CD41' : colors.muted }} />
                <Text style={[s.muted, { fontWeight: '600' }]}>{online ? 'Vision Engine Connected' : 'Connecting…'}</Text>
              </View>
            </View>
            {languageTray}
            {mainScroll}
          </View>
        </View>
      ) : (
        <View style={s.shell}>
          <View style={[s.header, { paddingHorizontal: isCompact ? 12 : 16, gap: isCompact ? 6 : 8 }]}>
            <View style={s.brandMark}>
              <BrandLogo size={25} />
            </View>
            <Text maxFontSizeMultiplier={1.25} style={[s.brand, isCompact && { fontSize: 16 }]}>
              <Text style={{ color: isDark ? '#FFFFFF' : '#1D1D1F' }}>Agri</Text>
              <Text style={{ color: colors.green }}>Sense</Text>
            </Text>
            <View style={s.flex} />
            <ThemePillToggle single />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Switch app language"
              accessibilityState={{ expanded: langMenuOpen }}
              hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
              onPress={() => setLangMenuOpen(!langMenuOpen)}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 5,
                  backgroundColor: langMenuOpen ? colors.pale : colors.pillBg,
                  borderWidth: 1,
                  borderColor: colors.line,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  borderRadius: 9999,
                  minHeight: 38,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Icon name="globe" size={15} color={colors.ink} />
              <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 12, fontWeight: '700', color: colors.ink }}>
                {isCompact ? activeLangItem.code.toUpperCase() : activeLangItem.label}
              </Text>
            </Pressable>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: colors.pillBg,
                borderWidth: 1,
                borderColor: colors.line,
                paddingHorizontal: 10,
                paddingVertical: 7,
                borderRadius: 9999,
                minHeight: 38,
              }}
            >
              <View
                style={{
                  width: 7,
                  height: 7,
                  borderRadius: 4,
                  backgroundColor: online ? '#28CD41' : colors.muted,
                }}
              />
              <Text maxFontSizeMultiplier={1.25} style={{ fontSize: 12, fontWeight: '600', color: colors.ink }}>
                {online ? (isCompact ? 'Ready' : 'AI Ready') : 'Offline'}
              </Text>
            </View>
          </View>

          {languageTray}
          {mainScroll}
          <BottomNav screen={j.screen} onNavigate={navigate} busy={j.busy} language={j.language} />
        </View>
      )}
    </SafeAreaView>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AgriSenseShell />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
