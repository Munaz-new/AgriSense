import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, IconName } from '../components/Icon';
import { BrandLogo, ThemePillToggle } from '../components/UI';
import { getAppStrings, GUIDE_LANGUAGES, type GuideLanguage } from '../treatmentGuidance';
import { getElevation1, getElevation2, getElevation3, useTheme } from '../theme';

export type Screen = 'home' | 'plants' | 'scan' | 'history' | 'more' | 'result' | 'dashboard';

const tabs: { screen: Screen; key: 'navHome' | 'navPlants' | 'navScan' | 'navHistory' | 'navMore'; icon: IconName }[] = [
  { screen: 'home', key: 'navHome', icon: 'home' },
  { screen: 'plants', key: 'navPlants', icon: 'plants' },
  { screen: 'scan', key: 'navScan', icon: 'scan' },
  { screen: 'history', key: 'navHistory', icon: 'history' },
  { screen: 'more', key: 'navMore', icon: 'more' },
];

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
  const { palette, isDark } = useTheme();
  const active = screen === 'result' ? 'scan' : screen === 'dashboard' ? 'history' : screen;
  const labels = getAppStrings(language);

  const barShadow = Platform.select({
    web: {
      boxShadow: isDark ? '0 -8px 32px rgba(0, 0, 0, 0.45)' : '0 -8px 28px rgba(15, 36, 25, 0.06)',
      backdropFilter: 'blur(22px)',
    } as object,
    ios: { shadowColor: '#122C1E', shadowOpacity: isDark ? 0.35 : 0.07, shadowRadius: 12, shadowOffset: { width: 0, height: -4 } },
    android: { elevation: 8 },
    default: {},
  });

  const scanShadow = Platform.select({
    web: {
      backgroundImage: isDark
        ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
        : 'linear-gradient(135deg, #1F704E 0%, #124932 100%)',
      boxShadow: isDark ? '0 8px 24px rgba(16, 185, 129, 0.36)' : '0 8px 20px rgba(23, 89, 62, 0.32)',
    } as object,
    ios: { shadowColor: '#1B5E42', shadowOpacity: 0.34, shadowRadius: 10, shadowOffset: { width: 0, height: 5 } },
    android: { elevation: 6 },
    default: {},
  });

  return (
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
            disabled={busy}
            onPress={() => onNavigate(tab.screen)}
            style={({ pressed }) => [
              styles.tab,
              pressed && !busy && { opacity: 0.8, transform: [{ scale: 0.96 }] },
            ]}
          >
            {isScan ? (
              <View
                style={[
                  styles.scanHalo,
                  { backgroundColor: isDark ? 'rgba(52, 211, 153, 0.16)' : 'rgba(255, 255, 255, 0.96)' },
                ]}
              >
                <View
                  style={[
                    styles.scan,
                    { backgroundColor: palette.greenBright, borderColor: palette.glassBorder, borderWidth: 1 },
                    isActive && { borderColor: isDark ? '#6EE7B7' : '#FFFFFF', borderWidth: 2 },
                    scanShadow,
                  ]}
                >
                  <Icon name={tab.icon} variant="dashboard" active size={23} color="#FFFFFF" />
                </View>
              </View>
            ) : (
              <View style={[styles.icon, isActive && { backgroundColor: palette.pale }]}>
                <Icon
                  name={tab.icon}
                  variant="default"
                  active={isActive}
                  size={21}
                  color={isActive ? palette.green : palette.muted}
                />
              </View>
            )}
            <Text
              style={[
                styles.label,
                { color: isScan ? palette.green : isActive ? palette.green : palette.muted },
                isActive && { fontWeight: '800' },
              ]}
            >
              {label}
            </Text>
            {!isScan && (
              <View
                style={{
                  width: isActive ? 16 : 4,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: isActive ? palette.green : 'transparent',
                }}
              />
            )}
          </Pressable>
        );
      })}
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
        backgroundColor: isDark ? 'rgba(13, 24, 18, 0.78)' : 'rgba(255, 255, 255, 0.72)',
        paddingHorizontal: 16,
        paddingVertical: 22,
        gap: 18,
        ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(24px)' } as object) : {}),
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4 }}>
        <View style={s.brandMark}>
          <BrandLogo size={26} />
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text style={s.brand}>
            <Text style={{ color: isDark ? '#E8F7EE' : '#0B3B24' }}>Agri</Text>
            <Text style={{ color: isDark ? '#4ADE80' : '#43A428' }}>Sense</Text>
          </Text>
          <Text style={[s.muted, { fontSize: 11 }]}>Plant Health Studio</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() => onNavigate('scan')}
        style={({ pressed }) => [
          {
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            paddingVertical: 12,
            paddingHorizontal: 14,
            borderRadius: 14,
            backgroundColor: palette.greenBright,
            borderWidth: 1,
            borderColor: palette.glassBorder,
            opacity: busy ? 0.5 : pressed ? 0.9 : 1,
            ...(Platform.OS === 'web'
              ? ({
                  backgroundImage: isDark
                    ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
                    : 'linear-gradient(135deg, #1E6D4D 0%, #124832 100%)',
                } as object)
              : {}),
            ...getElevation2(isDark),
          },
        ]}
      >
        <Icon name="scan" variant="dashboard" active size={18} color="#FFFFFF" />
        <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>{labels.scanPlantBtn}</Text>
      </Pressable>

      <View style={{ gap: 6, flex: 1 }}>
        <Text style={[s.eyebrow, { paddingHorizontal: 8, paddingBottom: 2 }]}>Navigation</Text>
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
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: isActive ? palette.glassBorder : 'transparent',
                  backgroundColor: isActive
                    ? isDark
                      ? 'rgba(52, 211, 153, 0.14)'
                      : 'rgba(255, 255, 255, 0.85)'
                    : 'transparent',
                  opacity: pressed && !busy ? 0.85 : 1,
                },
                isActive ? getElevation1(isDark) : undefined,
              ]}
            >
              <Icon
                name={tab.icon}
                variant="default"
                active={isActive}
                size={19}
                color={isActive ? palette.green : palette.muted}
              />
              <Text
                style={{
                  fontSize: 14,
                  fontWeight: isActive ? '700' : '500',
                  color: isActive ? palette.ink : palette.muted,
                  flex: 1,
                }}
              >
                {label}
              </Text>
              {isActive && (
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: palette.green }} />
              )}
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
            paddingHorizontal: 10,
            paddingVertical: 8,
            borderRadius: 12,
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
              backgroundColor: online ? '#10B981' : palette.muted,
            }}
          />
          <Text style={{ fontSize: 12.5, fontWeight: '700', color: online ? palette.green : palette.muted, flex: 1 }}>
            {online ? 'AI Service Ready' : 'Service Offline'}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
          <ThemePillToggle compact />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Switch app language"
            onPress={onToggleLangMenu}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 10,
              paddingVertical: 6,
              borderRadius: 999,
              borderWidth: 1,
              borderColor: palette.glassBorder,
              backgroundColor: langMenuOpen ? palette.pale : palette.pillBg,
              ...getElevation1(isDark),
            }}
          >
            <Icon name="globe" size={14} color={palette.ink} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: palette.ink }}>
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
    overflow: 'visible',
    borderTopWidth: 1,
    paddingTop: 7,
    paddingBottom: 9,
    paddingHorizontal: 10,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingVertical: 2,
    gap: 3,
    minHeight: 54,
  },
  icon: {
    width: 40,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanHalo: {
    width: 56,
    height: 56,
    borderRadius: 28,
    marginTop: -22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scan: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
});
