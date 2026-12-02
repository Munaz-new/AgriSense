import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon, IconName } from '../components/Icon';
import { colors } from '../theme';

export type Screen = 'home' | 'plants' | 'scan' | 'history' | 'more' | 'result' | 'dashboard';

const tabs: { screen: Screen; label: string; icon: IconName }[] = [
  { screen: 'home', label: 'Home', icon: 'home' },
  { screen: 'plants', label: 'My Plants', icon: 'plants' },
  { screen: 'scan', label: 'Scan', icon: 'scan' },
  { screen: 'history', label: 'History', icon: 'history' },
  { screen: 'more', label: 'More', icon: 'more' },
];

export function BottomNav({
  screen,
  onNavigate,
  busy,
}: {
  screen: Screen;
  onNavigate: (screen: Screen) => void;
  busy: boolean;
}) {
  const active = screen === 'result' ? 'scan' : screen === 'dashboard' ? 'history' : screen;
  return (
    <View accessibilityRole="tablist" style={styles.bar}>
      {tabs.map(tab => {
        const isActive = active === tab.screen;
        const isScan = tab.screen === 'scan';
        return (
          <Pressable
            key={tab.screen}
            accessibilityRole="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: isActive, disabled: busy }}
            disabled={busy}
            onPress={() => onNavigate(tab.screen)}
            style={({ pressed }) => [
              styles.tab,
              pressed && !busy && { opacity: 0.8, transform: [{ scale: 0.96 }] },
            ]}
          >
            {isScan ? (
              <View style={styles.scanHalo}>
                <View style={[styles.scan, isActive && styles.scanActive]}>
                  <Icon name={tab.icon} variant="dashboard" active size={23} color="#FFFFFF" />
                </View>
              </View>
            ) : (
              <View style={[styles.icon, isActive && styles.iconActive]}>
                <Icon
                  name={tab.icon}
                  variant="default"
                  active={isActive}
                  size={21}
                  color={isActive ? colors.green : colors.muted}
                />
              </View>
            )}
            <Text
              style={[
                styles.label,
                isScan && { color: colors.green, fontWeight: '700' },
                isActive && { color: colors.green, fontWeight: '800' },
              ]}
            >
              {tab.label}
            </Text>
            {!isScan && (
              <View
                style={{
                  width: isActive ? 14 : 4,
                  height: 3,
                  borderRadius: 2,
                  backgroundColor: isActive ? colors.green : 'transparent',
                }}
              />
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const barShadow = Platform.select({
  web: { boxShadow: '0 -8px 28px rgba(18, 44, 30, 0.05)' } as object,
  ios: { shadowColor: '#122C1E', shadowOpacity: 0.06, shadowRadius: 12, shadowOffset: { width: 0, height: -4 } },
  android: { elevation: 8 },
  default: {},
});

const scanShadow = Platform.select({
  web: { boxShadow: '0 8px 20px rgba(27, 94, 66, 0.34)' } as object,
  ios: { shadowColor: '#1B5E42', shadowOpacity: 0.34, shadowRadius: 10, shadowOffset: { width: 0, height: 5 } },
  android: { elevation: 6 },
  default: {},
});

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderColor: colors.line,
    backgroundColor: '#FFFFFF',
    paddingTop: 7,
    paddingBottom: 8,
    paddingHorizontal: 10,
    ...barShadow,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 62,
    gap: 3,
  },
  icon: {
    width: 52,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 9999,
  },
  iconActive: {
    backgroundColor: colors.pale,
    borderWidth: 1,
    borderColor: '#CBE0D2',
  },
  scanHalo: {
    marginTop: -12,
    padding: 3,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCE6DD',
  },
  scan: {
    backgroundColor: colors.green,
    width: 54,
    height: 44,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    ...scanShadow,
  },
  scanActive: {
    backgroundColor: colors.greenDark,
  },
  label: {
    fontSize: 11,
    color: colors.muted,
    letterSpacing: -0.1,
    fontWeight: '500',
  },
});
