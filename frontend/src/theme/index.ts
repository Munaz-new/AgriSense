import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Appearance, Platform, StyleSheet, useColorScheme } from 'react-native';
import { readStoredPref, writeStoredPref } from '../treatmentGuidance';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  mode: ThemeMode;
  forest: string;
  botanical: string;
  leaf: string;
  ivory: string;
  green: string;
  greenDark: string;
  greenBright: string;
  ink: string;
  muted: string;
  tertiary: string;
  paper: string;
  shellBg: string;
  canvas: string;
  surfaceSoft: string;
  cardSurface: string;
  glassStrong: string;
  glassBorder: string;
  line: string;
  pale: string;
  white: string;
  blue: string;
  amber: string;
  amberPaper: string;
  amberBorder: string;
  error: string;
  errorPaper: string;
  errorBorder: string;
  inputBg: string;
  navBg: string;
  heroSubtleText: string;
  badgeTextGreen: string;
  pillBg: string;
  progressTrack: string;
}

// AgriSense Signature Botanical Minimalism Palette
// Forest: #103D2B | Botanical: #28664A | Leaf: #DAEDC5 | Ivory: #F5F7F0
export const lightPalette: ThemePalette = {
  mode: 'light',
  forest: '#103D2B',
  botanical: '#28664A',
  leaf: '#DAEDC5',
  ivory: '#F5F7F0',
  green: '#103D2B',
  greenDark: '#103D2B',
  greenBright: '#28664A',
  ink: '#10241A',
  muted: '#485E52',
  tertiary: '#6A7F73',
  paper: '#F5F7F0',
  shellBg: Platform.OS === 'web' ? 'rgba(245, 247, 240, 0.90)' : '#F5F7F0',
  canvas: '#ECF0E6',
  surfaceSoft: Platform.OS === 'web' ? 'rgba(218, 237, 197, 0.28)' : '#EDF3E7',
  cardSurface: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.92)' : '#FFFFFF',
  glassStrong: '#FFFFFF',
  glassBorder: 'rgba(16, 61, 43, 0.08)',
  line: 'rgba(16, 61, 43, 0.10)',
  pale: '#DAEDC5',
  white: '#FFFFFF',
  blue: '#0B5CAD',
  amber: '#8C4E08',
  amberPaper: '#FDF3E3',
  amberBorder: '#EFC98E',
  error: '#9F2B24',
  errorPaper: '#FDECEB',
  errorBorder: '#EBB8B4',
  inputBg: '#FFFFFF',
  navBg: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.94)' : '#FFFFFF',
  heroSubtleText: '#E2F0DA',
  badgeTextGreen: '#103D2B',
  pillBg: '#EEF3EA',
  progressTrack: 'rgba(16, 61, 43, 0.12)',
};

export const darkPalette: ThemePalette = {
  mode: 'dark',
  forest: '#103D2B',
  botanical: '#28664A',
  leaf: '#DAEDC5',
  ivory: '#F5F7F0',
  green: '#8CE09A',
  greenDark: '#0C2B1E',
  greenBright: '#28664A',
  ink: '#F2F5EE',
  muted: '#B6C7BD',
  tertiary: '#869B8F',
  paper: '#0B1611',
  shellBg: Platform.OS === 'web' ? 'rgba(11, 22, 17, 0.92)' : '#0B1611',
  canvas: '#060D0A',
  surfaceSoft: Platform.OS === 'web' ? 'rgba(40, 102, 74, 0.20)' : '#14261D',
  cardSurface: Platform.OS === 'web' ? 'rgba(19, 34, 27, 0.88)' : '#122119',
  glassStrong: '#172A20',
  glassBorder: 'rgba(218, 237, 197, 0.14)',
  line: 'rgba(218, 237, 197, 0.13)',
  pale: '#1A3A2B',
  white: '#122119',
  blue: '#6BB5FF',
  amber: '#F8BE58',
  amberPaper: '#2A2010',
  amberBorder: 'rgba(248, 190, 88, 0.35)',
  error: '#F68780',
  errorPaper: '#2E1617',
  errorBorder: 'rgba(246, 135, 128, 0.35)',
  inputBg: '#0E1B15',
  navBg: Platform.OS === 'web' ? 'rgba(14, 27, 21, 0.94)' : '#101F18',
  heroSubtleText: '#DAEDC5',
  badgeTextGreen: '#DAEDC5',
  pillBg: '#182B22',
  progressTrack: 'rgba(218, 237, 197, 0.18)',
};

// Backwards-compatible default colors export
export const colors = lightPalette;

const THEME_STORAGE_KEY = 'agrisense.themePreference';

function readStoredPreference(): ThemePreference {
  const val = readStoredPref(THEME_STORAGE_KEY);
  if (val === 'light' || val === 'dark' || val === 'system') return val;
  return 'light';
}

function writeStoredPreference(pref: ThemePreference): void {
  writeStoredPref(THEME_STORAGE_KEY, pref);
}

export function getElevation1(isDark: boolean) {
  return Platform.select({
    web: {
      boxShadow: isDark
        ? '0 1px 2px rgba(0, 0, 0, 0.28)'
        : '0 1px 3px rgba(16, 61, 43, 0.05)',
    } as object,
    ios: {
      shadowColor: isDark ? '#000000' : '#103D2B',
      shadowOpacity: isDark ? 0.24 : 0.04,
      shadowRadius: 4,
      shadowOffset: { width: 0, height: 1 },
    },
    android: { elevation: 1 },
    default: {},
  });
}

export function getElevation2(isDark: boolean) {
  return Platform.select({
    web: {
      boxShadow: isDark
        ? '0 8px 24px rgba(0, 0, 0, 0.36)'
        : '0 6px 20px rgba(16, 61, 43, 0.06), 0 1px 3px rgba(16, 61, 43, 0.03)',
      backdropFilter: 'blur(16px)',
    } as object,
    ios: {
      shadowColor: isDark ? '#000000' : '#103D2B',
      shadowOpacity: isDark ? 0.32 : 0.06,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
    },
    android: { elevation: 2 },
    default: {},
  });
}

export function getElevation3(isDark: boolean) {
  return Platform.select({
    web: {
      boxShadow: isDark
        ? '0 18px 42px rgba(0, 0, 0, 0.56)'
        : '0 16px 38px rgba(16, 61, 43, 0.09), 0 4px 12px rgba(16, 61, 43, 0.04)',
      backdropFilter: 'blur(22px)',
    } as object,
    ios: {
      shadowColor: isDark ? '#000000' : '#103D2B',
      shadowOpacity: isDark ? 0.42 : 0.12,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 5 },
    default: {},
  });
}

export function createStyles(p: ThemePalette) {
  const isDark = p.mode === 'dark';
  const e1 = getElevation1(isDark);

  const primaryBtnSurface = Platform.select({
    web: {
      backgroundImage: isDark
        ? 'linear-gradient(135deg, #28664A 0%, #1B4E37 100%)'
        : 'linear-gradient(135deg, #28664A 0%, #103D2B 100%)',
      boxShadow: isDark
        ? '0 4px 14px rgba(0, 0, 0, 0.36)'
        : '0 4px 14px rgba(16, 61, 43, 0.18)',
      transition: 'transform 160ms ease, opacity 160ms ease',
    } as object,
    ios: {
      shadowColor: '#103D2B',
      shadowOpacity: 0.2,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
    },
    android: { elevation: 2 },
    default: {},
  });

  const heroBg = Platform.select({
    web: {
      backgroundImage: isDark
        ? 'linear-gradient(135deg, #0D2F21 0%, #194A35 100%)'
        : 'linear-gradient(135deg, #103D2B 0%, #28664A 100%)',
      boxShadow: isDark
        ? '0 12px 30px rgba(0, 0, 0, 0.42)'
        : '0 12px 28px rgba(16, 61, 43, 0.16)',
    } as object,
    ios: {
      shadowColor: '#103D2B',
      shadowOpacity: 0.18,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
    },
    android: { elevation: 3 },
    default: {},
  });

  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: p.canvas,
      ...(Platform.OS === 'web'
        ? ({
            backgroundImage: isDark
              ? 'radial-gradient(circle at 20% 0%, rgba(40, 102, 74, 0.14) 0%, transparent 46%)'
              : 'radial-gradient(circle at 18% 0%, rgba(218, 237, 197, 0.48) 0%, transparent 48%), radial-gradient(circle at 86% 100%, rgba(40, 102, 74, 0.08) 0%, transparent 44%)',
          } as object)
        : {}),
    },
    shell: {
      flex: 1,
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
      backgroundColor: p.paper,
      borderColor: p.glassBorder,
      ...(Platform.OS === 'web'
        ? ({
            borderLeftWidth: 1,
            borderRightWidth: 1,
          } as object)
        : {}),
    },
    desktopShell: {
      flex: 1,
      width: '100%',
      maxWidth: 1200,
      alignSelf: 'center',
      flexDirection: 'row',
      marginVertical: Platform.OS === 'web' ? 14 : 0,
      borderRadius: Platform.OS === 'web' ? 22 : 0,
      overflow: 'hidden',
      backgroundColor: p.shellBg,
      borderWidth: Platform.OS === 'web' ? 1 : 0,
      borderColor: isDark ? 'rgba(218, 237, 197, 0.12)' : 'rgba(255, 255, 255, 0.92)',
      ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(24px)' } as object) : {}),
      ...getElevation3(isDark),
    },
    page: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32, gap: 16 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 16,
      paddingVertical: 11,
      borderBottomWidth: 1,
      borderColor: p.line,
      backgroundColor: p.navBg,
      ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(18px)' } as object) : {}),
    },
    brandMark: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: isDark ? '#F5F7F0' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(218, 237, 197, 0.25)' : 'rgba(16, 61, 43, 0.08)',
      alignItems: 'center',
      justifyContent: 'center',
      ...e1,
    },
    brand: { fontSize: 18, fontWeight: '800', color: p.ink, letterSpacing: -0.45 },
    eyebrow: {
      fontSize: 11.5,
      fontWeight: '700',
      letterSpacing: 0.75,
      color: p.muted,
      textTransform: 'uppercase',
    },
    title: { fontSize: 25, lineHeight: 32, fontWeight: '700', color: p.ink, letterSpacing: -0.6 },
    heading: { fontSize: 18, lineHeight: 24, fontWeight: '600', color: p.ink, letterSpacing: -0.25 },
    body: { fontSize: 15.5, lineHeight: 23, color: p.ink, letterSpacing: -0.05 },
    muted: { fontSize: 13.5, lineHeight: 20, color: p.muted },
    card: {
      backgroundColor: p.cardSurface,
      borderRadius: 18,
      padding: 18,
      gap: 14,
      borderWidth: 1,
      borderColor: p.glassBorder,
      ...e1,
    },
    softCard: {
      backgroundColor: p.surfaceSoft,
      borderRadius: 14,
      padding: 15,
      gap: 10,
      borderWidth: 1,
      borderColor: p.line,
    },
    selected: {
      borderColor: p.green,
      borderWidth: 1.5,
      backgroundColor: isDark ? 'rgba(40, 102, 74, 0.28)' : 'rgba(218, 237, 197, 0.42)',
    },
    hero: {
      backgroundColor: p.forest,
      borderRadius: 22,
      padding: 20,
      gap: 12,
      overflow: 'hidden',
      position: 'relative',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(218, 237, 197, 0.18)' : 'rgba(255, 255, 255, 0.14)',
      ...heroBg,
    },
    heroTitle: { fontSize: 24, lineHeight: 30, color: '#FFFFFF', fontWeight: '700', letterSpacing: -0.5 },
    heroBody: { fontSize: 14.5, lineHeight: 21.5, color: p.heroSubtleText, maxWidth: 460 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    flex: { flex: 1, minWidth: 0 },
    section: { gap: 14 },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
    metric: { fontSize: 28, lineHeight: 34, fontWeight: '700', color: p.ink, letterSpacing: -0.75 },
    badge: {
      backgroundColor: p.pale,
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 9999,
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: p.line,
    },
    badgeText: { color: p.badgeTextGreen, fontSize: 12.5, fontWeight: '700', letterSpacing: 0.15 },
    button: {
      minHeight: 50,
      backgroundColor: p.botanical,
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 14,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 9,
      ...primaryBtnSurface,
    },
    buttonCompact: {
      minHeight: 44,
      paddingVertical: 9,
      paddingHorizontal: 14,
      borderRadius: 12,
      gap: 7,
    },
    buttonText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15.5, textAlign: 'center', letterSpacing: -0.1 },
    buttonCompactText: { fontSize: 14, fontWeight: '600' },
    secondary: {
      backgroundColor: p.pillBg,
      borderWidth: 1,
      borderColor: p.line,
      ...(Platform.OS === 'web' ? ({ backgroundImage: 'none', boxShadow: 'none' } as object) : {}),
    },
    secondaryText: { color: p.ink },
    disabled: { opacity: 0.48 },
    field: { gap: 7 },
    label: { fontSize: 14.5, fontWeight: '600', color: p.ink },
    input: {
      minHeight: 48,
      paddingHorizontal: 15,
      paddingVertical: 11,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: p.line,
      backgroundColor: p.inputBg,
      color: p.ink,
      fontSize: 15.5,
    },
    notice: {
      backgroundColor: p.surfaceSoft,
      borderRadius: 13,
      padding: 14,
      color: p.ink,
      fontSize: 13.5,
      lineHeight: 20.5,
      borderWidth: 1,
      borderColor: p.line,
    },
    error: {
      backgroundColor: p.errorPaper,
      color: p.error,
      padding: 14,
      borderRadius: 13,
      fontSize: 14,
      lineHeight: 20.5,
      borderWidth: 1,
      borderColor: p.errorBorder,
    },
    photo: { width: '100%', height: 240, borderRadius: 15, backgroundColor: p.pale, resizeMode: 'cover' },
    thumbnail: { width: 62, height: 62, borderRadius: 14, backgroundColor: p.pale },
    placeholder: {
      minHeight: 214,
      backgroundColor: p.surfaceSoft,
      borderRadius: 18,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: isDark ? 'rgba(140, 224, 154, 0.36)' : 'rgba(40, 102, 74, 0.34)',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 10,
      padding: 24,
    },
    divider: {
      height: 1,
      backgroundColor: p.line,
    },
    empty: { alignItems: 'center', paddingVertical: 32, gap: 12 },
    link: { minHeight: 48, justifyContent: 'center' },
    linkText: { fontSize: 14, color: p.green, fontWeight: '700' },
  });
}

export const s = createStyles(lightPalette);

export interface AppTheme {
  preference: ThemePreference;
  setPreference: (pref: ThemePreference) => void;
  toggleDark: () => void;
  mode: ThemeMode;
  isDark: boolean;
  reduceMotion: boolean;
  palette: ThemePalette;
  colors: ThemePalette;
  s: ReturnType<typeof createStyles>;
}

const defaultTheme: AppTheme = {
  preference: 'light',
  setPreference: () => {},
  toggleDark: () => {},
  mode: 'light',
  isDark: false,
  reduceMotion: false,
  palette: lightPalette,
  colors: lightPalette,
  s,
};

const ThemeContext = createContext<AppTheme>(defaultTheme);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme?.() ?? Appearance?.getColorScheme?.() ?? 'light';
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    setPreferenceState(readStoredPreference());
    let active = true;
    try {
      void AccessibilityInfo?.isReduceMotionEnabled?.().then(enabled => {
        if (active) setReduceMotion(Boolean(enabled));
      });
    } catch {
      // Ignore on unsupported runners
    }
    const sub = AccessibilityInfo?.addEventListener?.('reduceMotionChanged', enabled => {
      setReduceMotion(Boolean(enabled));
    });
    let webMq: MediaQueryList | null = null;
    const onWebMqChange = (event: MediaQueryListEvent) => {
      if (active) setReduceMotion(Boolean(event.matches));
    };
    if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
      try {
        webMq = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (webMq.matches) setReduceMotion(true);
        webMq.addEventListener?.('change', onWebMqChange);
      } catch {
        // Ignore
      }
    }
    return () => {
      active = false;
      sub?.remove?.();
      webMq?.removeEventListener?.('change', onWebMqChange);
    };
  }, []);

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    writeStoredPreference(next);
  };

  const mode: ThemeMode = preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  const isDark = mode === 'dark';
  const palette = isDark ? darkPalette : lightPalette;

  const value = useMemo<AppTheme>(() => {
    const computedStyles = createStyles(palette);
    return {
      preference,
      setPreference,
      toggleDark: () => setPreference(isDark ? 'light' : 'dark'),
      mode,
      isDark,
      reduceMotion,
      palette,
      colors: palette,
      s: computedStyles,
    };
  }, [preference, mode, isDark, reduceMotion, palette]);

  return React.createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): AppTheme {
  return useContext(ThemeContext);
}
