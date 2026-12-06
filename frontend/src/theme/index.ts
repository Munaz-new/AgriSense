import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AccessibilityInfo, Appearance, Platform, StyleSheet, useColorScheme } from 'react-native';
import { readStoredPref, writeStoredPref } from '../treatmentGuidance';

export type BrandTheme = 'blue' | 'green';
export type ThemePreference = 'light' | 'dark' | 'system';
export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  brandTheme: BrandTheme;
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
  navActiveBg: string;
  navActiveBorder: string;
  selectedBg: string;
  placeholderBorder: string;
  focusRing: string;
  stepBorder: string;
}

const ACCENTS: Record<
  BrandTheme,
  Record<
    ThemeMode,
    Pick<
      ThemePalette,
      | 'forest'
      | 'botanical'
      | 'leaf'
      | 'green'
      | 'greenDark'
      | 'greenBright'
      | 'glassBorder'
      | 'pale'
      | 'blue'
      | 'badgeTextGreen'
      | 'navActiveBg'
      | 'navActiveBorder'
      | 'selectedBg'
      | 'placeholderBorder'
      | 'focusRing'
      | 'stepBorder'
    >
  >
> = {
  // Default: Apple-inspired Blue theme (#0066CC light / #52AEFF dark foreground)
  blue: {
    light: {
      forest: '#272729',
      botanical: '#0066CC',
      leaf: '#E8F2FC',
      green: '#0066CC',
      greenDark: '#0055B3',
      greenBright: '#0066CC',
      glassBorder: '#DCE5EE',
      pale: '#E8F2FC',
      blue: '#0066CC',
      badgeTextGreen: '#0066CC',
      navActiveBg: 'rgba(0, 102, 204, 0.09)',
      navActiveBorder: 'rgba(0, 102, 204, 0.24)',
      selectedBg: '#F2F7FD',
      placeholderBorder: 'rgba(0, 102, 204, 0.34)',
      focusRing: 'rgba(0, 102, 204, 0.20)',
      stepBorder: 'rgba(0, 102, 204, 0.14)',
    },
    dark: {
      forest: '#272729',
      botanical: '#0066CC',
      leaf: 'rgba(82, 174, 255, 0.16)',
      green: '#52AEFF',
      greenDark: '#0055B3',
      greenBright: '#0066CC',
      glassBorder: 'rgba(255, 255, 255, 0.14)',
      pale: 'rgba(82, 174, 255, 0.16)',
      blue: '#52AEFF',
      badgeTextGreen: '#52AEFF',
      navActiveBg: 'rgba(82, 174, 255, 0.16)',
      navActiveBorder: 'rgba(82, 174, 255, 0.32)',
      selectedBg: 'rgba(82, 174, 255, 0.14)',
      placeholderBorder: 'rgba(82, 174, 255, 0.36)',
      focusRing: 'rgba(82, 174, 255, 0.24)',
      stepBorder: 'rgba(82, 174, 255, 0.24)',
    },
  },
  // Secondary: AgriSense Botanical Forest Green theme (#1F6E4A light / #5CC98D dark foreground)
  green: {
    light: {
      forest: '#1D3327',
      botanical: '#1F6E4A',
      leaf: '#EAF3EE',
      green: '#1F6E4A',
      greenDark: '#17573A',
      greenBright: '#1F6E4A',
      glassBorder: '#DCE5DF',
      pale: '#EAF3EE',
      blue: '#1F6E4A',
      badgeTextGreen: '#1F6E4A',
      navActiveBg: 'rgba(31, 110, 74, 0.08)',
      navActiveBorder: 'rgba(31, 110, 74, 0.22)',
      selectedBg: '#F2F8F5',
      placeholderBorder: 'rgba(31, 110, 74, 0.34)',
      focusRing: 'rgba(31, 110, 74, 0.18)',
      stepBorder: 'rgba(31, 110, 74, 0.14)',
    },
    dark: {
      forest: '#1C2A22',
      botanical: '#1F6E4A',
      leaf: 'rgba(92, 201, 141, 0.16)',
      green: '#5CC98D',
      greenDark: '#17573A',
      greenBright: '#1F6E4A',
      glassBorder: 'rgba(255, 255, 255, 0.14)',
      pale: 'rgba(92, 201, 141, 0.16)',
      blue: '#5CC98D',
      badgeTextGreen: '#5CC98D',
      navActiveBg: 'rgba(92, 201, 141, 0.14)',
      navActiveBorder: 'rgba(92, 201, 141, 0.32)',
      selectedBg: 'rgba(92, 201, 141, 0.14)',
      placeholderBorder: 'rgba(92, 201, 141, 0.36)',
      focusRing: 'rgba(92, 201, 141, 0.22)',
      stepBorder: 'rgba(92, 201, 141, 0.24)',
    },
  },
};

export function getPalette(brandTheme: BrandTheme = 'blue', mode: ThemeMode = 'light'): ThemePalette {
  const accent = ACCENTS[brandTheme][mode];
  if (mode === 'dark') {
    return {
      brandTheme,
      mode: 'dark',
      ...accent,
      ivory: '#F5F5F7',
      ink: '#FFFFFF',
      muted: '#CCCCCC',
      tertiary: '#8E8E93',
      paper: '#1D1D1F',
      shellBg: '#1D1D1F',
      canvas: '#000000',
      surfaceSoft: '#2A2A2C',
      cardSurface: '#272729',
      glassStrong: '#252527',
      line: 'rgba(255, 255, 255, 0.14)',
      white: '#272729',
      amber: '#FF9F0A',
      amberPaper: '#2C2111',
      amberBorder: 'rgba(255, 159, 10, 0.35)',
      error: '#FF6961',
      errorPaper: '#2F1616',
      errorBorder: 'rgba(255, 105, 97, 0.35)',
      inputBg: '#252527',
      navBg: Platform.OS === 'web' ? 'rgba(29, 29, 31, 0.84)' : '#1D1D1F',
      heroSubtleText: '#CCCCCC',
      pillBg: '#2A2A2C',
      progressTrack: 'rgba(255, 255, 255, 0.14)',
    };
  }
  return {
    brandTheme,
    mode: 'light',
    ...accent,
    ivory: '#F5F5F7',
    ink: '#1D1D1F',
    muted: '#6E6E73',
    tertiary: '#7A7A7A',
    paper: '#F5F5F7',
    shellBg: '#F5F5F7',
    canvas: '#F5F5F7',
    surfaceSoft: '#FAFAFC',
    cardSurface: '#FFFFFF',
    glassStrong: '#FFFFFF',
    line: '#E0E0E0',
    white: '#FFFFFF',
    amber: '#9A4B00',
    amberPaper: '#FFF6EB',
    amberBorder: '#E8C597',
    error: '#C91F16',
    errorPaper: '#FFF2F1',
    errorBorder: '#F2BDB9',
    inputBg: '#FFFFFF',
    navBg: Platform.OS === 'web' ? 'rgba(245, 245, 247, 0.84)' : '#F5F5F7',
    heroSubtleText: '#CCCCCC',
    pillBg: '#FAFAFC',
    progressTrack: 'rgba(0, 0, 0, 0.08)',
  };
}

export const lightPalette: ThemePalette = getPalette('blue', 'light');
export const darkPalette: ThemePalette = getPalette('blue', 'dark');
export const greenLightPalette: ThemePalette = getPalette('green', 'light');
export const greenDarkPalette: ThemePalette = getPalette('green', 'dark');

// Backwards-compatible default colors export (Apple Blue + Light Mode by default)
export const colors = lightPalette;

const THEME_STORAGE_KEY = 'agrisense.themePreference';
const BRAND_THEME_STORAGE_KEY = 'agrisense.brandTheme';

export function readStoredPreference(): ThemePreference {
  const val = readStoredPref(THEME_STORAGE_KEY);
  if (val === 'light' || val === 'dark' || val === 'system') return val;
  return 'light';
}

function writeStoredPreference(pref: ThemePreference): void {
  writeStoredPref(THEME_STORAGE_KEY, pref);
}

export function readStoredBrandTheme(): BrandTheme {
  const val = readStoredPref(BRAND_THEME_STORAGE_KEY);
  if (val === 'blue' || val === 'green') return val;
  return 'blue';
}

function writeStoredBrandTheme(brand: BrandTheme): void {
  writeStoredPref(BRAND_THEME_STORAGE_KEY, brand);
}

// Apple spec: zero drop shadows on chrome cards/buttons; frosted blur on sticky bars;
// single soft shadow reserved exclusively for plant/leaf photography frames.
export function getElevation1(_isDark: boolean) {
  return {};
}

export function getElevation2(_isDark: boolean) {
  return Platform.select({
    web: {
      backdropFilter: 'saturate(180%) blur(20px)',
    } as object,
    default: {},
  });
}

export function getElevation3(_isDark: boolean) {
  return Platform.select({
    web: {
      backdropFilter: 'saturate(180%) blur(20px)',
    } as object,
    default: {},
  });
}

export function getProductPhotoShadow(isDark: boolean) {
  return Platform.select({
    web: {
      boxShadow: isDark ? '3px 5px 30px rgba(0, 0, 0, 0.45)' : '3px 5px 30px rgba(0, 0, 0, 0.22)',
    } as object,
    ios: {
      shadowColor: '#000000',
      shadowOpacity: isDark ? 0.42 : 0.22,
      shadowRadius: 16,
      shadowOffset: { width: 3, height: 5 },
    },
    android: { elevation: 4 },
    default: {},
  });
}

const DISPLAY_FONT = Platform.OS === 'web' ? 'SF Pro Display, -apple-system, BlinkMacSystemFont, system-ui, sans-serif' : undefined;
const TEXT_FONT = Platform.OS === 'web' ? 'SF Pro Text, -apple-system, BlinkMacSystemFont, system-ui, sans-serif' : undefined;

export function createStyles(p: ThemePalette) {
  const isDark = p.mode === 'dark';

  const primaryBtnSurface = Platform.select({
    web: {
      transition: 'transform 140ms ease, opacity 140ms ease',
    } as object,
    default: {},
  });

  const heroBg = {};

  return StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: p.canvas,
    },
    shell: {
      flex: 1,
      width: '100%',
      maxWidth: 520,
      alignSelf: 'center',
      backgroundColor: p.paper,
      borderColor: p.line,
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
      borderRadius: Platform.OS === 'web' ? 18 : 0,
      overflow: 'hidden',
      backgroundColor: p.shellBg,
      borderWidth: Platform.OS === 'web' ? 1 : 0,
      borderColor: p.line,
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
      ...(Platform.OS === 'web' ? ({ backdropFilter: 'saturate(180%) blur(20px)' } as object) : {}),
    },
    brandMark: {
      width: 38,
      height: 38,
      borderRadius: 11,
      backgroundColor: '#FFFFFF',
      borderWidth: 1,
      borderColor: p.line,
      alignItems: 'center',
      justifyContent: 'center',
    },
    brand: {
      ...(DISPLAY_FONT ? { fontFamily: DISPLAY_FONT } : {}),
      fontSize: 19,
      fontWeight: '600',
      color: p.ink,
      letterSpacing: -0.35,
    },
    eyebrow: {
      ...(TEXT_FONT ? { fontFamily: TEXT_FONT } : {}),
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: 0.4,
      color: p.muted,
      textTransform: 'uppercase',
    },
    title: {
      ...(DISPLAY_FONT ? { fontFamily: DISPLAY_FONT } : {}),
      fontSize: 28,
      lineHeight: 33,
      fontWeight: '600',
      color: p.ink,
      letterSpacing: -0.28,
    },
    heading: {
      ...(DISPLAY_FONT ? { fontFamily: DISPLAY_FONT } : {}),
      fontSize: 21,
      lineHeight: 26,
      fontWeight: '600',
      color: p.ink,
      letterSpacing: -0.24,
    },
    body: {
      ...(TEXT_FONT ? { fontFamily: TEXT_FONT } : {}),
      fontSize: 17,
      lineHeight: 25,
      fontWeight: '400',
      color: p.ink,
      letterSpacing: -0.374,
    },
    muted: {
      ...(TEXT_FONT ? { fontFamily: TEXT_FONT } : {}),
      fontSize: 14,
      lineHeight: 20,
      fontWeight: '400',
      color: p.muted,
      letterSpacing: -0.224,
    },
    card: {
      backgroundColor: p.cardSurface,
      borderRadius: 18,
      padding: 20,
      gap: 16,
      borderWidth: 1,
      borderColor: p.line,
    },
    softCard: {
      backgroundColor: p.surfaceSoft,
      borderRadius: 14,
      padding: 16,
      gap: 10,
      borderWidth: 1,
      borderColor: p.line,
    },
    selected: {
      borderColor: p.blue,
      borderWidth: 1.5,
      backgroundColor: p.selectedBg,
    },
    hero: {
      backgroundColor: p.forest,
      borderRadius: 18,
      padding: 24,
      gap: 12,
      overflow: 'hidden',
      position: 'relative',
      borderWidth: 1,
      borderColor: isDark ? 'rgba(255, 255, 255, 0.14)' : '#272729',
      ...heroBg,
    },
    heroTitle: {
      ...(DISPLAY_FONT ? { fontFamily: DISPLAY_FONT } : {}),
      fontSize: 28,
      lineHeight: 33,
      color: '#FFFFFF',
      fontWeight: '600',
      letterSpacing: -0.28,
    },
    heroBody: {
      ...(TEXT_FONT ? { fontFamily: TEXT_FONT } : {}),
      fontSize: 17,
      lineHeight: 24,
      fontWeight: '400',
      color: p.heroSubtleText,
      letterSpacing: -0.224,
      maxWidth: 480,
    },
    row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
    wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
    flex: { flex: 1, minWidth: 0 },
    section: { gap: 16 },
    between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
    metric: {
      ...(DISPLAY_FONT ? { fontFamily: DISPLAY_FONT } : {}),
      fontSize: 32,
      lineHeight: 36,
      fontWeight: '600',
      color: p.ink,
      letterSpacing: -0.374,
    },
    badge: {
      backgroundColor: p.pale,
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: 9999,
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: p.line,
    },
    badgeText: {
      ...(TEXT_FONT ? { fontFamily: TEXT_FONT } : {}),
      color: p.badgeTextGreen,
      fontSize: 12,
      fontWeight: '600',
      letterSpacing: -0.12,
    },
    button: {
      minHeight: 48,
      backgroundColor: p.botanical,
      paddingVertical: 11,
      paddingHorizontal: 22,
      borderRadius: 9999,
      alignItems: 'center',
      justifyContent: 'center',
      flexDirection: 'row',
      gap: 8,
      ...primaryBtnSurface,
    },
    buttonCompact: {
      minHeight: 42,
      paddingVertical: 8,
      paddingHorizontal: 15,
      borderRadius: 9999,
      gap: 6,
    },
    buttonText: {
      ...(TEXT_FONT ? { fontFamily: TEXT_FONT } : {}),
      color: '#FFFFFF',
      fontWeight: '600',
      fontSize: 17,
      textAlign: 'center',
      letterSpacing: -0.374,
    },
    buttonCompactText: { fontSize: 14, fontWeight: '400', letterSpacing: -0.224 },
    secondary: {
      backgroundColor: p.pillBg,
      borderWidth: 1,
      borderColor: p.line,
    },
    secondaryText: { color: p.ink },
    disabled: { opacity: 0.48 },
    field: { gap: 7 },
    label: {
      ...(TEXT_FONT ? { fontFamily: TEXT_FONT } : {}),
      fontSize: 14,
      fontWeight: '600',
      letterSpacing: -0.224,
      color: p.ink,
    },
    input: {
      ...(TEXT_FONT ? { fontFamily: TEXT_FONT } : {}),
      minHeight: 48,
      paddingHorizontal: 20,
      paddingVertical: 11,
      borderRadius: 9999,
      borderWidth: 1,
      borderColor: p.line,
      backgroundColor: p.inputBg,
      color: p.ink,
      fontSize: 17,
    },
    notice: {
      ...(TEXT_FONT ? { fontFamily: TEXT_FONT } : {}),
      backgroundColor: p.surfaceSoft,
      borderRadius: 12,
      padding: 14,
      color: p.ink,
      fontSize: 14,
      lineHeight: 20,
      letterSpacing: -0.224,
      borderWidth: 1,
      borderColor: p.line,
    },
    error: {
      ...(TEXT_FONT ? { fontFamily: TEXT_FONT } : {}),
      backgroundColor: p.errorPaper,
      color: p.error,
      padding: 14,
      borderRadius: 12,
      fontSize: 14,
      lineHeight: 20,
      letterSpacing: -0.224,
      borderWidth: 1,
      borderColor: p.errorBorder,
    },
    photo: { width: '100%', height: 240, borderRadius: 14, backgroundColor: p.pale, resizeMode: 'cover' },
    thumbnail: { width: 62, height: 62, borderRadius: 12, backgroundColor: p.pale },
    placeholder: {
      minHeight: 214,
      backgroundColor: p.surfaceSoft,
      borderRadius: 18,
      borderWidth: 1.5,
      borderStyle: 'dashed',
      borderColor: p.placeholderBorder,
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
  brandTheme: BrandTheme;
  setBrandTheme: (theme: BrandTheme) => void;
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
  brandTheme: 'blue',
  setBrandTheme: () => {},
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
  const [brandTheme, setBrandThemeState] = useState<BrandTheme>(readStoredBrandTheme);
  const [preference, setPreferenceState] = useState<ThemePreference>(readStoredPreference);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    setBrandThemeState(readStoredBrandTheme());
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

  const setBrandTheme = (next: BrandTheme) => {
    setBrandThemeState(next);
    writeStoredBrandTheme(next);
  };

  const setPreference = (next: ThemePreference) => {
    setPreferenceState(next);
    writeStoredPreference(next);
  };

  const mode: ThemeMode = preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  const isDark = mode === 'dark';
  const palette = useMemo(() => getPalette(brandTheme, mode), [brandTheme, mode]);

  const value = useMemo<AppTheme>(() => {
    const computedStyles = createStyles(palette);
    return {
      brandTheme,
      setBrandTheme,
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
  }, [brandTheme, preference, mode, isDark, reduceMotion, palette]);

  return React.createElement(ThemeContext.Provider, { value }, children);
}

export function useTheme(): AppTheme {
  return useContext(ThemeContext);
}
