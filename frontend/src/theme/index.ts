import { Platform, StyleSheet } from 'react-native';

// Premium botanical studio palette: crisp ivory stone, deep forest emerald, and warm architectural neutrals.
export const colors = {
  green: '#17593E',
  greenDark: '#0F3626',
  greenBright: '#237A56',
  ink: '#132019',
  muted: '#5F6F66',
  paper: '#F4F6F2',
  canvas: '#EAEEE8',
  surfaceSoft: '#F5F7F4',
  line: 'rgba(19, 32, 25, 0.08)',
  pale: '#E4F0E7',
  white: '#FFFFFF',
  blue: '#0066CC',
  amber: '#9A5B13',
  amberPaper: '#FEF4E6',
  error: '#A63A32',
  errorPaper: '#FDEEEC',
};

const cardShadow = Platform.select({
  web: {
    boxShadow: '0 8px 30px rgba(15, 36, 25, 0.055), 0 1px 3px rgba(15, 36, 25, 0.04)',
  } as object,
  ios: { shadowColor: '#0F2419', shadowOpacity: 0.06, shadowRadius: 14, shadowOffset: { width: 0, height: 5 } },
  android: { elevation: 3 },
  default: {},
});

const shellShadow = Platform.select({
  web: {
    boxShadow: '0 28px 90px rgba(15, 36, 25, 0.11)',
  } as object,
  default: {},
});

const primaryBtnShadow = Platform.select({
  web: {
    backgroundImage: 'linear-gradient(135deg, #1A6547 0%, #124832 100%)',
    boxShadow: '0 8px 20px rgba(23, 89, 62, 0.24)',
  } as object,
  ios: { shadowColor: '#17593E', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 } },
  android: { elevation: 4 },
  default: {},
});

const heroBg = Platform.select({
  web: {
    backgroundImage: 'linear-gradient(135deg, #0D3021 0%, #164C35 55%, #1E6346 100%)',
    boxShadow: '0 20px 44px rgba(13, 48, 33, 0.22)',
  } as object,
  default: {},
});

export const s = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.canvas,
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage:
            'radial-gradient(circle at 15% 0%, #DCEBDD 0%, transparent 42%), radial-gradient(circle at 88% 12%, #E5ECDD 0%, transparent 38%)',
        } as object)
      : {}),
  },
  shell: {
    flex: 1,
    width: '100%',
    maxWidth: 920,
    alignSelf: 'center',
    backgroundColor: colors.paper,
    borderColor: 'rgba(19, 32, 25, 0.07)',
    ...(Platform.OS === 'web' ? { borderLeftWidth: 1, borderRightWidth: 1 } : {}),
    ...shellShadow,
  },
  page: { paddingHorizontal: 14, paddingTop: 16, paddingBottom: 28, gap: 14 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderColor: 'rgba(19, 32, 25, 0.06)',
    backgroundColor: Platform.OS === 'web' ? 'rgba(255, 255, 255, 0.90)' : colors.white,
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(16px)' } as object) : {}),
  },
  brandMark: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: colors.greenDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...(Platform.OS === 'web'
      ? ({
          backgroundImage: 'linear-gradient(135deg, #1E6B4B 0%, #0F3626 100%)',
          boxShadow: '0 4px 12px rgba(15, 54, 38, 0.22)',
        } as object)
      : {}),
  },
  brand: { fontSize: 18.5, fontWeight: '800', color: colors.ink, letterSpacing: -0.5 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 1.0, color: colors.muted, textTransform: 'uppercase' },
  title: { fontSize: 26, lineHeight: 32, fontWeight: '800', color: colors.ink, letterSpacing: -0.8 },
  heading: { fontSize: 18.5, lineHeight: 24, fontWeight: '700', color: colors.ink, letterSpacing: -0.35 },
  body: { fontSize: 14.5, lineHeight: 21.5, color: colors.ink, letterSpacing: -0.1 },
  muted: { fontSize: 13, lineHeight: 18.5, color: colors.muted },
  card: {
    backgroundColor: colors.white,
    borderRadius: 20,
    padding: 16,
    gap: 13,
    borderWidth: 1,
    borderColor: 'rgba(19, 32, 25, 0.05)',
    ...cardShadow,
  },
  softCard: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: 16,
    padding: 14,
    gap: 10,
  },
  selected: {
    borderColor: colors.green,
    borderWidth: 1.5,
    backgroundColor: '#F3FAF5',
  },
  hero: {
    backgroundColor: colors.greenDark,
    borderRadius: 22,
    padding: 20,
    gap: 13,
    overflow: 'hidden',
    position: 'relative',
    ...heroBg,
  },
  heroTitle: { fontSize: 26, lineHeight: 32, color: colors.white, fontWeight: '800', letterSpacing: -0.7 },
  heroBody: { fontSize: 14.5, lineHeight: 21.5, color: '#D7E9DC', maxWidth: 460 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  wrap: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  flex: { flex: 1, minWidth: 0 },
  section: { gap: 12 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' },
  metric: { fontSize: 28, lineHeight: 32, fontWeight: '800', color: colors.ink, letterSpacing: -0.8 },
  badge: {
    backgroundColor: colors.pale,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 9999,
    alignSelf: 'flex-start',
  },
  badgeText: { color: colors.green, fontSize: 11.5, fontWeight: '700', letterSpacing: 0.25 },
  button: {
    minHeight: 48,
    backgroundColor: colors.green,
    paddingVertical: 12,
    paddingHorizontal: 22,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 9,
    ...primaryBtnShadow,
  },
  buttonCompact: {
    minHeight: 36,
    paddingVertical: 7,
    paddingHorizontal: 14,
    borderRadius: 11,
    gap: 6,
  },
  buttonText: { color: colors.white, fontWeight: '700', fontSize: 14.5, textAlign: 'center', letterSpacing: -0.15 },
  buttonCompactText: { fontSize: 13, fontWeight: '600' },
  secondary: {
    backgroundColor: '#F3F6F3',
    borderWidth: 1,
    borderColor: 'rgba(19, 32, 25, 0.08)',
    ...(Platform.OS === 'web' ? ({ backgroundImage: 'none', boxShadow: 'none' } as object) : {}),
  },
  secondaryText: { color: colors.ink },
  disabled: { opacity: 0.45 },
  field: { gap: 7 },
  label: { fontSize: 13.5, fontWeight: '600', color: colors.ink },
  input: {
    minHeight: 48,
    paddingHorizontal: 15,
    paddingVertical: 11,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(19, 32, 25, 0.14)',
    backgroundColor: '#FAFBF9',
    color: colors.ink,
    fontSize: 15,
  },
  notice: {
    backgroundColor: '#F1F6F2',
    borderRadius: 14,
    padding: 13,
    color: '#2F4F3C',
    fontSize: 13,
    lineHeight: 20,
  },
  error: {
    backgroundColor: colors.errorPaper,
    color: colors.error,
    padding: 14,
    borderRadius: 14,
    fontSize: 13.5,
    lineHeight: 20,
  },
  photo: { width: '100%', height: 240, borderRadius: 16, backgroundColor: colors.pale, resizeMode: 'cover' },
  thumbnail: { width: 58, height: 58, borderRadius: 14, backgroundColor: colors.pale },
  placeholder: {
    minHeight: 210,
    backgroundColor: '#EFF5F0',
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#B5CEBD',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
    padding: 24,
    ...(Platform.OS === 'web'
      ? ({ backgroundImage: 'linear-gradient(180deg, #F4F9F5 0%, #EBF3ED 100%)' } as object)
      : {}),
  },
  divider: { height: 1, backgroundColor: 'rgba(19, 32, 25, 0.07)' },
  empty: { alignItems: 'center', paddingVertical: 30, gap: 10 },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontSize: 13, color: colors.green, fontWeight: '600' },
});
