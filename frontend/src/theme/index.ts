import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, Platform, StyleSheet, useColorScheme } from 'react-native';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  mode: ThemeMode;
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

export const lightPalette: ThemePalette = {
  mode: 'light',
  green: '#17593E',
  greenDark: '#0F3626',
  greenBright: '#237A56',
  ink: '#0F1C15',
  muted: 'rgba(15, 28, 21, 0.66)',
  tertiary: 'rgba(15, 28, 21, 0.46)',
  paper: '#F4F7F4',
  shellBg: 'rgba(246, 250, 247, 0.72)',
  canvas: '#E8EFE9',
  surfaceSoft: Platform.OS === 'web' ? 'rgba(236, 243, 238, 0.72)' : '#EFF5F0',
  cardSurface: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.86)' : '#FFFFFF',
  glassStrong: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.94)' : '#FFFFFF',
  glassBorder: Platform.OS === 'web' ? 'rgba(15, 28, 21, 0.08)' : 'rgba(15, 28, 21, 0.08)',
  line: 'rgba(15, 28, 21, 0.09)',
  pale: '#E3F1E7',
  white: '#FFFFFF',
  blue: '#0066CC',
  amber: '#9A5B13',
  amberPaper: Platform.OS === 'web' ? 'rgba(254, 244, 230, 0.90)' : '#FEF4E6',
  amberBorder: '#F3D2A2',
  error: '#A63A32',
  errorPaper: Platform.OS === 'web' ? 'rgba(253, 238, 236, 0.92)' : '#FDEEEC',
  errorBorder: '#ECC5C0',
  inputBg: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.85)' : '#FAFBF9',
  navBg: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.86)' : '#FFFFFF',
  heroSubtleText: '#D9ECE0',
  badgeTextGreen: '#17593E',
  pillBg: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.68)' : '#F2F6F3',
  progressTrack: 'rgba(15, 28, 21, 0.10)',
};

export const darkPalette: ThemePalette = {
  mode: 'dark',
  green: '#34D399',
  greenDark: '#0A251A',
  greenBright: '#10B981',
  ink: '#F3F7F4',
  muted: 'rgba(255, 255, 255, 0.72)',
  tertiary: 'rgba(255, 255, 255, 0.48)',
  paper: '#0B1510',
  shellBg: 'rgba(10, 20, 15, 0.80)',
  canvas: '#060D09',
  surfaceSoft: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.06)' : '#17271E',
  cardSurface: Platform.OS === 'web' ? 'rgba(20, 34, 26, 0.72)' : '#122018',
  glassStrong: Platform.OS === 'web' ? 'rgba(26, 44, 34, 0.84)' : '#182A20',
  glassBorder: 'rgba(255, 255, 255, 0.14)',
  line: 'rgba(255, 255, 255, 0.12)',
  pale: Platform.OS === 'web' ? 'rgba(52, 211, 153, 0.16)' : '#143326',
  white: '#111E17',
  blue: '#60A5FA',
  amber: '#FBBF24',
  amberPaper: Platform.OS === 'web' ? 'rgba(245, 158, 11, 0.16)' : '#2B2110',
  amberBorder: 'rgba(251, 191, 36, 0.34)',
  error: '#F87171',
  errorPaper: Platform.OS === 'web' ? 'rgba(239, 68, 68, 0.16)' : '#2E1718',
  errorBorder: 'rgba(248, 113, 113, 0.34)',
  inputBg: Platform.OS === 'web' ? 'rgba(0, 0, 0, 0.32)' : '#0E1913',
  navBg: Platform.OS === 'web' ? 'rgba(12, 22, 17, 0.86)' : '#0F1C15',
  heroSubtleText: '#D3EBDD',
  badgeTextGreen: '#6EE7B7',
  pillBg: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.09)' : '#1A2D23',
  progressTrack: 'rgba(255, 255, 255, 0.14)',
};

// Backwards-compatible default colors export
export const colors = lightPalette;

const THEME_STORAGE_KEY = 'agrisense.themePreference';

function readStoredPreference(): ThemePreference {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const val = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (val === 'light' || val === 'dark' || val === 'system') return val;
    }
  } catch {
    // Ignore storage unavailability
  }
  return 'light';
}

function writeStoredPreference(pref: ThemePreference): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(THEME_STORAGE_KEY, pref);
    }
  } catch {
    // Ignore storage unavailability
  }
}

export function getElevation1(isDark: boolean) {
  return Platform.select({
    web: {
      boxShadow: isDark
        ? '0 1px 0 rgba(255,255,255,0.06) inset, 0 4px 12px rgba(0,0,0,0.35), 0 1px 3px rgba(0,0,0,0.22)'
        : '0 1px 0 rgba(0,0,0,0.03), 0 2px 4px rgba(0,0,0,0.04), 0 6px 12px rgba(15,36,25,0.06)',
      backdropFilter: 'blur(14px)',
    } as object,
    ios: {
      shadowColor: isDark ? '#000000' : '#0F2419',
      shadowOpacity: isDark ? 0.35 : 0.07,
      shadowRadius: 8,
      shadowOffset: { width: 0, height: 3 },
    },
    android: { elevation: 2 },
    default: {},
  });
}

export function getElevation2(isDark: boolean) {
  return Platform.select({
    web: {
      boxShadow: isDark
        ? '0 1px 0 rgba(255,255,255,0.08) inset, 0 12px 30px rgba(0,0,0,0.48), 0 4px 10px rgba(0,0,0,0.28)'
        : '0 1px 0 rgba(255,255,255,0.8) inset, 0 4px 10px rgba(0,0,0,0.04), 0 12px 26px rgba(15,36,25,0.09)',
      backdropFilter: 'blur(20px)',
    } as object,
    ios: {
      shadowColor: isDark ? '#000000' : '#0F2419',
      shadowOpacity: isDark ? 0.42 : 0.1,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 4 },
    default: {},
  });
}

export function getElevation3(isDark: boolean) {
  return Platform.select({
    web: {
      boxShadow: isDark
        ? '0 1px 0 rgba(255,255,255,0.10) inset, 0 20px 44px rgba(0,0,0,0.65), 0 8px 20px rgba(0,0,0,0.4)'
        : '0 5px 10px rgba(0,0,0,0.05), 0 15px 30px rgba(0,0,0,0.12), 0 20px 40px rgba(15,36,25,0.14)',
      backdropFilter: 'blur(24px)',
    } as object,
    ios: {
      shadowColor: isDark ? '#000000' : '#0F2419',
      shadowOpacity: isDark ? 0.5 : 0.18,
      shadowRadius: 24,
      shadowOffset: { width: 0, height: 12 },
    },
    android: { elevation: 8 },
    default: {},
  });
}

export function createStyles(p: ThemePalette) {
  const isDark = p.mode === 'dark';
  const e1 = getElevation1(isDark);
  const e2 = getElevation2(isDark);

  const primaryBtnSurface = Platform.select({
    web: {
      backgroundImage: isDark
        ? 'linear-gradient(135deg, #10B981 0%, #059669 100%)'
        : 'linear-gradient(135deg, #1D6E4D 0%, #114731 100%)',
      boxShadow: isDark
        ? '0 1px 0 rgba(255,255,255,0.22) inset, 0 8px 22px rgba(16, 185, 129, 0.28)'
        : '0 1px 0 rgba(255,255,255,0.22) inset, 0 8px 20px rgba(23, 89, 62, 0.24)',
      transition: 'transform 160ms ease, opacity 160ms ease, box-shadow 180ms ease',
    } as object,
    ios: {
      shadowColor: isDark ? '#10B981' : '#17593E',
      shadowOpacity: 0.28,
      shadowRadius: 10,
      shadowOffset: { width: 0, height: 4 },
    },
    android: { elevation: 4 },
    default: {},
  });

  const heroBg = Platform.select({
    web: {
      backgroundImage: isDark
        ? 'linear-gradient(135deg, #092218 0%, #0F3B29 52%, #15533A 100%)'
        : 'linear-gradient(135deg, #0D3021 0%, #164C35 55%, #1E6547 100%)',
      boxShadow: isDark
        ? '0 1px 0 rgba(255,255,255,0.14) inset, 0 22px 48px rgba(0, 0, 0, 0.5)'
        : '0 1px 0 rgba(255,255,255,0.16) inset, 0 20px 44px rgba(13, 48, 33, 0.24)',
    } as object,
    ios: {
      shadowColor: '#0D3021',
      shadowOpacity: 0.25,
      shadowRadius: 18,
      shadowOffset: { width: 0, height: 8 },
    },
    android: { elevation: 5 },
    default: {},
  });

  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: p.canvas,
      ...(Platform.OS === 'web'
        ? ({
            backgroundImage: isDark
              ? 'radial-gradient(circle at 18% 0%, rgba(16, 185, 129, 0.14) 0%, transparent 45%), radial-gradient(circle at 86% 100%, rgba(56, 189, 248, 0.08) 0%, transparent 42%)'
              : 'radial-gradient(circle at 15% 0%, rgba(35, 122, 86, 0.11) 0%, transparent 44%), radial-gradient(circle at 88% 100%, rgba(148, 163, 184, 0.12) 0%, transparent 44%)',
          } as object)
        : {}),
    },
    shell: {
      flex: 1,
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
      backgroundColor: Platform.OS === 'web' ? p.shellBg : p.paper,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(255, 255, 255, 0.85)',
      ...(Platform.OS === 'web'
        ? ({
            borderLeftWidth: 1,
            borderRightWidth: 1,
            backdropFilter: 'blur(24px)',
          } as object)
        : {}),
      ...e2,
    },
    desktopShell: {
      flex: 1,
      width: '100%',
      maxWidth: 1220,
      alignSelf: 'center',
      flexDirection: 'row',
      marginVertical: Platform.OS === 'web' ? 14 : 0,
      borderRadius: Platform.OS === 'web' ? 22 : 0,
      overflow: 'hidden',
      backgroundColor: Platform.OS === 'web' ? (isDark ? 'rgba(11, 20, 15, 0.84)' : 'rgba(247, 250, 248, 0.78)') : p.paper,
      borderWidth: Platform.OS === 'web' ? 1 : 0,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(255, 255, 255, 0.92)',
      ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(28px)' } as object) : {}),
      ...getElevation3(isDark),
    },
    page: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 32, gap: 14 },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      paddingHorizontal: 16,
      paddingTop: 10,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderColor: p.line,
      backgroundColor: p.navBg,
      ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(20px)' } as object) : {}),
    },
    brandMark: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: isDark ? 'rgba(246, 250, 247, 0.96)' : '#FFFFFF',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(15, 28, 21, 0.08)',
      alignItems: 'center',
      justifyContent: 'center',
      ...e1,
    },
    brand: { fontSize: 17.5, fontWeight: '800', color: p.ink, letterSpacing: -0.45 },
    eyebrow: {
      fontSize: 11,
      fontWeight: '700',
      letterSpacing: 0.85,
      color: p.muted,
      textTransform: 'uppercase',
    },
    title: { fontSize: 24, lineHeight: 30, fontWeight: '700', color: p.ink, letterSpacing: -0.75 },
    heading: { fontSize: 17, lineHeight: 23, fontWeight: '600', color: p.ink, letterSpacing: -0.3 },
    body: { fontSize: 14.5, lineHeight: 21, color: p.ink, letterSpacing: -0.1 },
    muted: { fontSize: 12.5, lineHeight: 18, color: p.muted },
    card: {
      backgroundColor: p.cardSurface,
      borderRadius: 16,
      padding: 20,
      gap: 14,
      borderWidth: 1,
      borderColor: p.glassBorder,
      ...(Platform.OS === 'web'
        ? ({
            backgroundImage: isDark
              ? 'linear-gradient(180deg, rgba(28, 43, 34, 0.82) 0%, rgba(16, 26, 20, 0.76) 100%)'
              : 'linear-gradient(180deg, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0.78) 100%)',
            transition: 'border-color 180ms ease, transform 180ms ease',
          } as object)
        : {}),
      ...e2,
    },
    softCard: {
      backgroundColor: p.surfaceSoft,
      borderRadius: 14,
      padding: 14,
      gap: 10,
      borderWidth: 1,
      borderColor: p.line,
    },
    selected: {
      borderColor: p.green,
      borderWidth: 1.5,
      backgroundColor: isDark ? 'rgba(52, 211, 153, 0.11)' : 'rgba(232, 246, 236, 0.85)',
    },
    hero: {
      backgroundColor: p.greenDark,
      borderRadius: 20,
      padding: 20,
      gap: 12,
      overflow: 'hidden',
      position: 'relative',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(110, 231, 183, 0.20)' : 'rgba(255, 255, 255, 0.24)',
      ...heroBg,
    },
    heroTitle: { fontSize: 25, lineHeight: 31, color: '#FFFFFF', fontWeight: '700', letterSpacing: -0.8 },
    heroBody: { fontSize: 14, lineHeight: 20, color: p.heroSubtleText, maxWidth: 480 },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    flex: { flex: 1, minWidth: 0 },
    section: { gap: 12 },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
    metric: { fontSize: 28, lineHeight: 32, fontWeight: '700', color: p.ink, letterSpacing: -0.85 },
    badge: {
      backgroundColor: p.pale,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 9999,
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(110, 231, 183, 0.22)' : 'rgba(23, 89, 62, 0.10)',
    },
    badgeText: { color: p.badgeTextGreen, fontSize: 11.5, fontWeight: '700', letterSpacing: 0.2 },
    button: {
      minHeight: 46,
      backgroundColor: p.greenBright,
      paddingVertical: 11,
      paddingHorizontal: 20,
      borderRadius: 12,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 9,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255,255,255,0.20)' : 'rgba(255,255,255,0.28)',
      ...primaryBtnSurface,
    },
    buttonCompact: {
      minHeight: 38,
      paddingVertical: 7,
      paddingHorizontal: 13,
      borderRadius: 10,
      gap: 6,
    },
    buttonText: { color: '#FFFFFF', fontWeight: '600', fontSize: 15, textAlign: 'center', letterSpacing: -0.15 },
    buttonCompactText: { fontSize: 13, fontWeight: '600' },
    secondary: {
      backgroundColor: p.pillBg,
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(255, 255, 255, 0.92)',
      ...(Platform.OS === 'web'
        ? ({
            backgroundImage: isDark
              ? 'linear-gradient(180deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0.04) 100%)'
              : 'linear-gradient(180deg, rgba(255,255,255,0.82) 0%, rgba(240,245,241,0.68) 100%)',
          } as object)
        : {}),
      ...e1,
    },
    secondaryText: { color: p.ink },
    disabled: { opacity: 0.45 },
    field: { gap: 7 },
    label: { fontSize: 13.5, fontWeight: '600', color: p.ink },
    input: {
      minHeight: 46,
      paddingHorizontal: 14,
      paddingVertical: 10,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: p.line,
      backgroundColor: p.inputBg,
      color: p.ink,
      fontSize: 15,
    },
    notice: {
      backgroundColor: p.surfaceSoft,
      borderRadius: 12,
      padding: 13,
      color: p.ink,
      fontSize: 13,
      lineHeight: 20,
      borderWidth: 1,
      borderColor: p.line,
    },
    error: {
      backgroundColor: p.errorPaper,
      color: p.error,
      padding: 13,
      borderRadius: 12,
      fontSize: 13.5,
      lineHeight: 20,
      borderWidth: 1,
      borderColor: p.errorBorder,
    },
    photo: { width: '100%', height: 240, borderRadius: 14, backgroundColor: p.pale, resizeMode: 'cover' },
    thumbnail: { width: 58, height: 58, borderRadius: 14, backgroundColor: p.pale },
    placeholder: {
      minHeight: 210,
      backgroundColor: p.surfaceSoft,
      borderRadius: 18,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: isDark ? 'rgba(52, 211, 153, 0.34)' : '#B5CEBD',
      justifyContent: 'center',
      alignItems: 'center',
      gap: 10,
      padding: 24,
      ...(Platform.OS === 'web'
        ? ({
            backgroundImage: isDark
              ? 'linear-gradient(180deg, rgba(16, 42, 30, 0.55) 0%, rgba(10, 24, 17, 0.55) 100%)'
              : 'linear-gradient(180deg, rgba(244, 249, 245, 0.85) 0%, rgba(235, 243, 237, 0.72) 100%)',
          } as object)
        : {}),
    },
    divider: {
      height: 1,
      backgroundColor: p.line,
      ...(Platform.OS === 'web'
        ? ({
            backgroundImage: isDark
              ? 'radial-gradient(ellipse at center, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0) 75%)'
              : 'radial-gradient(ellipse at center, rgba(15,28,21,0.18) 0%, rgba(15,28,21,0) 75%)',
            backgroundColor: 'transparent',
          } as object)
        : {}),
    },
    empty: { alignItems: 'center', paddingVertical: 30, gap: 10 },
    link: { minHeight: 44, justifyContent: 'center' },
    linkText: { fontSize: 13, color: p.green, fontWeight: '600' },
  });
}

export const s = createStyles(lightPalette);

export interface AppTheme {
  preference: ThemePreference;
  setPreference: (pref: ThemePreference) => void;
  toggleDark: () => void;
  mode: ThemeMode;
  isDark: boolean;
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
  palette: lightPalette,
  colors: lightPalette,
  s,
};

const ThemeContext = createContext<AppTheme>(defaultTheme);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme?.() ?? Appearance?.getColorScheme?.() ?? 'light';
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);

  useEffect(() => {
    setPreferenceState(readStoredPreference());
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
      palette,
      colors: palette,
      s: computedStyles,
    };
  }, [preference, mode, isDark, palette]);

  return React.createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): AppTheme {
  return useContext(ThemeContext);
}
