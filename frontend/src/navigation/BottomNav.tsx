import React, { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from '../components/Icon';
import { BrandLogo, ThemePillToggle } from '../components/UI';
import { getAppStrings, GUIDE_LANGUAGES, type GuideLanguage } from '../treatmentGuidance';
import { getElevation1, getElevation2, useTheme } from '../theme';

export type Screen = 'home' | 'plants' | 'scan' | 'history' | 'more' | 'result' | 'dashboard';

const tabs: { screen: Screen; key: 'navHome' | 'navPlants' | 'navScan' | 'navHistory' | 'navMore'; icon: IconName }[] = [
  { screen: 'home', key: 'navHome', icon: 'home' },
  { screen: 'plants', key: 'navPlants', icon: 'plants' },
  { screen: 'scan', key: 'navScan', icon: 'scan' },
  { screen: 'history', key: 'navHistory', icon: 'history' },
  { screen: 'more', key: 'navMore', icon: 'more' },
];

function triggerGentleSelectionFeedback() {
  if (Platform.OS === 'web') return;
  try {
    // Optional: only fires if expo-haptics is ever bundled; never requires extra permissions.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const haptics = require('expo-haptics') as { selectionAsync?: () => Promise<void> } | undefined;
    void haptics?.selectionAsync?.();
  } catch {
    // Gracefully no-op when optional module isn't installed
  }
}

function NavPillIcon({
  icon,
  isActive,
  color,
  pillBg,
  reduceMotion,
}: {
  icon: IconName;
  isActive: boolean;
  color: string;
  pillBg: string;
  reduceMotion: boolean;
}) {
  const scale = useRef(new Animated.Value(isActive ? 1 : 0.92)).current;

  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: isActive ? 1 : 0.94,
      friction: 7,
      tension: 120,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [isActive, reduceMotion, scale]);

  return (
    <Animated.View
      style={[
        styles.iconCircle,
        { transform: [{ scale }] },
        isActive && { backgroundColor: pillBg },
      ]}
    >
      <Icon name={icon} variant="default" active={isActive} size={21} color={color} />
    </Animated.View>
  );
}

export function BottomNav({
  screen,
  onNavigate,
  busy,
  language = 'en',
}: {
  screen: Screen;
  onNavigate: (screen: Screen) => void;
  busy: boolean;
  language?: GuideLanguage;
}) {
  const { palette, isDark, reduceMotion } = useTheme();
  const insets = useSafeAreaInsets();
  const active = screen === 'result' ? 'scan' : screen === 'dashboard' ? 'history' : screen;
  const labels = getAppStrings(language);
  const bottomPad = Math.max(insets?.bottom || 0, 8);

  const barShadow = Platform.select({
    web: {
      boxShadow: isDark ? '0 -6px 24px rgba(0, 0, 0, 0.36)' : '0 -6px 22px rgba(16, 61, 43, 0.06)',
      backdropFilter: 'blur(20px)',
    } as object,
    ios: {
      shadowColor: '#103D2B',
      shadowOpacity: isDark ? 0.32 : 0.07,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: -4 },
    },
    android: { elevation: 6 },
    default: {},
  });

  return (
    <View
      style={{
        backgroundColor: 'transparent',
        paddingHorizontal: 8,
        paddingBottom: bottomPad,
        paddingTop: 4,
      }}
    >
      <View
        accessibilityRole="tablist"
        style={[
          styles.bar,
          {
            borderColor: palette.line,
            backgroundColor: palette.navBg,
          },
          barShadow,
        ]}
      >
        {tabs.map(tab => {
          const isActive = active === tab.screen;
          const isScan = tab.screen === 'scan';
          const label = labels[tab.key];
          return (
            <Pressable
              key={tab.screen}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: isActive, disabled: busy }}
              android_ripple={!busy ? { color: palette.leaf, borderless: true } : undefined}
              disabled={busy}
              onPress={() => {
                triggerGentleSelectionFeedback();
                onNavigate(tab.screen);
              }}
              style={({ pressed }) => [
                styles.tab,
                pressed && !busy && !reduceMotion && { opacity: 0.85, transform: [{ scale: 0.96 }] },
                pressed && !busy && reduceMotion && { opacity: 0.82 },
              ]}
            >
              {isScan ? (
                <View
                  style={[
                    styles.scanButton,
                    {
                      backgroundColor: isActive ? palette.forest : palette.botanical,
                      borderColor: isDark ? 'rgba(218, 237, 197, 0.32)' : 'rgba(255, 255, 255, 0.25)',
                    },
                    getElevation1(isDark),
                  ]}
                >
                  <Icon name={tab.icon} variant="dashboard" active size={21} color="#FFFFFF" />
                </View>
              ) : (
                <NavPillIcon
                  icon={tab.icon}
                  isActive={isActive}
                  color={isActive ? palette.green : palette.muted}
                  pillBg={palette.pale}
                  reduceMotion={reduceMotion}
                />
              )}
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={1.25}
                style={[
                  styles.label,
                  { color: isScan ? palette.green : isActive ? palette.green : palette.muted },
                  isActive && { fontWeight: '700' },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function DesktopSideNav({
  screen,
  onNavigate,
  busy,
  language = 'en',
  online,
  langMenuOpen,
  onToggleLangMenu,
}: {
  screen: Screen;
  onNavigate: (screen: Screen) => void;
  busy: boolean;
  language?: GuideLanguage;
  online: boolean;
  langMenuOpen: boolean;
  onToggleLangMenu: () => void;
}) {
  const { palette, isDark, s } = useTheme();
  const active = screen === 'result' ? 'scan' : screen === 'dashboard' ? 'history' : screen;
  const labels = getAppStrings(language);
  const activeLangItem = GUIDE_LANGUAGES.find(item => item.code === language) || GUIDE_LANGUAGES[0];

  return (
    <View
      style={{
        width: 256,
        borderRightWidth: 1,
        borderColor: palette.line,
        backgroundColor: isDark ? 'rgba(13, 25, 19, 0.88)' : 'rgba(255, 255, 255, 0.78)',
        paddingHorizontal: 16,
        paddingVertical: 22,
        gap: 18,
        ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(20px)' } as object) : {}),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
        <View style={s.brandMark}>
          <BrandLogo size={26} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.brand}>
            <Text style={{ color: isDark ? '#F2F5EE' : '#103D2B' }}>Agri</Text>
            <Text style={{ color: isDark ? '#8CE09A' : '#28664A' }}>Sense</Text>
          </Text>
          <Text style={[s.muted, { fontSize: 12 }]}>Plant Health Studio</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={labels.scanPlantBtn}
        accessibilityState={{ disabled: busy }}
        disabled={busy}
        onPress={() => onNavigate('scan')}
        style={({ pressed }) => [
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            minHeight: 48,
            paddingVertical: 12,
            paddingHorizontal: 14,
            borderRadius: 14,
            backgroundColor: palette.forest,
            borderWidth: 1,
            borderColor: isDark ? 'rgba(218, 237, 197, 0.25)' : 'rgba(255, 255, 255, 0.2)',
            opacity: busy ? 0.5 : pressed ? 0.9 : 1,
            ...(Platform.OS === 'web'
              ? ({
                  backgroundImage: 'linear-gradient(135deg, #103D2B 0%, #28664A 100%)',
                } as object)
              : {}),
            ...getElevation2(isDark),
          },
        ]}
      >
        <Icon name="scan" variant="dashboard" active size={18} color="#FFFFFF" />
        <Text style={{ fontSize: 14.5, fontWeight: '700', color: '#FFFFFF' }}>{labels.scanPlantBtn}</Text>
      </Pressable>

      <View style={{ gap: 6, flex: 1 }}>
        <Text style={[s.eyebrow, { paddingHorizontal: 10, paddingBottom: 2 }]}>Navigation</Text>
        {tabs.map(tab => {
          const isActive = active === tab.screen;
          const label = labels[tab.key];
          return (
            <Pressable
              key={tab.screen}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: isActive, disabled: busy }}
              disabled={busy}
              onPress={() => onNavigate(tab.screen)}
              style={({ pressed }) => [
                {
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 10,
                  minHeight: 48,
                  paddingHorizontal: 10,
                  paddingVertical: 7,
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: isActive
                    ? isDark
                      ? 'rgba(140, 224, 154, 0.28)'
                      : 'rgba(40, 102, 74, 0.22)'
                    : 'transparent',
                  backgroundColor: isActive
                    ? isDark
                      ? 'rgba(40, 102, 74, 0.28)'
                      : 'rgba(218, 237, 197, 0.45)'
                    : 'transparent',
                  opacity: pressed && !busy ? 0.85 : 1,
                  ...(Platform.OS === 'web' ? ({ transition: 'all 150ms ease' } as object) : {}),
                },
              ]}
            >
              <View
                style={{
                  width: 3.5,
                  height: 22,
                  borderRadius: 2,
                  backgroundColor: isActive ? palette.green : 'transparent',
                }}
              />
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: isActive ? (isDark ? 'rgba(140, 224, 154, 0.2)' : palette.leaf) : 'transparent',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon
                  name={tab.icon}
                  variant="default"
                  active={isActive}
                  size={19}
                  color={isActive ? palette.green : palette.muted}
                />
              </View>
              <Text
                style={{
                  fontSize: 14.5,
                  fontWeight: isActive ? '700' : '500',
                  color: isActive ? palette.ink : palette.muted,
                  flex: 1,
                }}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={s.divider} />

      <View style={{ gap: 10 }}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 13,
            backgroundColor: palette.surfaceSoft,
            borderWidth: 1,
            borderColor: palette.line,
          }}
        >
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: online ? '#22C55E' : palette.muted,
            }}
          />
          <Text style={{ fontSize: 13, fontWeight: '700', color: online ? palette.green : palette.muted, flex: 1 }}>
            {online ? 'AI Service Ready' : 'Service Offline'}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <ThemePillToggle compact />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Switch app language"
            accessibilityState={{ expanded: langMenuOpen }}
            hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
            onPress={onToggleLangMenu}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              minHeight: 40,
              paddingHorizontal: 12,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: palette.line,
              backgroundColor: langMenuOpen ? palette.pale : palette.pillBg,
              ...getElevation1(isDark),
            }}
          >
            <Icon name="globe" size={15} color={palette.ink} />
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: palette.ink }}>
              {activeLangItem.code.toUpperCase()}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 24,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    gap: 3,
    minWidth: 48,
    minHeight: 58,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanButton: {
    width: 46,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
});
