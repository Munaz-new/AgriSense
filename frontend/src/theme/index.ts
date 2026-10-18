import { StyleSheet } from 'react-native';

// Calm, editorial neutrals from the design reference, grounded in AgriSense green.
export const colors={
  green: '#216449',greenDark: '#194B37',ink: '#1D2923',muted: '#68766E',
  paper: '#F5F6F3',line: '#E4E8E2',pale: '#E9F0E8',white: '#FFFFFF',
  blue: '#0066CC',error: '#9B3A32',errorPaper: '#FBEDEA',
};

export const s=StyleSheet.create({
  safe: { flex: 1,backgroundColor: '#E9ECE8' },
  shell: { flex: 1,width: '100%',maxWidth: 680,alignSelf: 'center',backgroundColor: colors.paper },
  page: { paddingHorizontal: 22,paddingTop: 24,paddingBottom: 32,gap: 22 },
  header: { flexDirection: 'row',alignItems: 'center',gap: 10,paddingHorizontal: 22,paddingTop: 14,paddingBottom: 13,borderBottomWidth: 1,borderColor: colors.line,backgroundColor: colors.white },
  brand: { fontSize: 22,fontWeight: '700',color: colors.ink,letterSpacing: -0.7 },
  eyebrow: { fontSize: 11,fontWeight: '600',letterSpacing: 1.1,color: colors.muted,textTransform: 'uppercase' },
  title: { fontSize: 32,lineHeight: 37,fontWeight: '600',color: colors.ink,letterSpacing: -0.9 },
  heading: { fontSize: 19,lineHeight: 24,fontWeight: '600',color: colors.ink,letterSpacing: -0.3 },
  body: { fontSize: 16,lineHeight: 24,color: colors.ink,letterSpacing: -0.15 },
  muted: { fontSize: 13,lineHeight: 20,color: colors.muted },
  card: { backgroundColor: colors.white,borderRadius: 18,padding: 20,gap: 14,borderWidth: 1,borderColor: colors.line },
  selected: { borderColor: colors.green,backgroundColor: '#F4F8F3' },
  hero: { backgroundColor: colors.greenDark,borderRadius: 20,padding: 25,gap: 17,overflow: 'hidden' },
  heroTitle: { fontSize: 32,lineHeight: 36,color: colors.white,fontWeight: '600',letterSpacing: -0.8 },
  heroBody: { fontSize: 15,lineHeight: 23,color: '#E1ECE4',maxWidth: 310 },
  row: { flexDirection: 'row',alignItems: 'center',gap: 12 },wrap: { flexDirection: 'row',gap: 8,flexWrap: 'wrap' },flex: { flex: 1,minWidth: 0 },
  section: { gap: 13 },between: { flexDirection: 'row',alignItems: 'center',justifyContent: 'space-between',gap: 12 },
  metric: { fontSize: 30,lineHeight: 36,fontWeight: '600',color: colors.ink,letterSpacing: -0.8 },
  badge: { backgroundColor: colors.pale,paddingHorizontal: 11,paddingVertical: 6,borderRadius: 9999,alignSelf: 'flex-start' },
  badgeText: { color: colors.green,fontSize: 11,fontWeight: '700',letterSpacing: 0.1 },
  button: { minHeight: 46,backgroundColor: colors.green,paddingVertical: 11,paddingHorizontal: 20,borderRadius: 9999,alignItems: 'center',justifyContent: 'center',flexDirection: 'row',gap: 9 },
  buttonText: { color: colors.white,fontWeight: '600',fontSize: 14,textAlign: 'center',letterSpacing: -0.1 },
  secondary: { backgroundColor: '#F7F9F6',borderWidth: 1,borderColor: colors.line },secondaryText: { color: colors.green },disabled: { opacity: 0.45 },
  field: { gap: 8 },label: { fontSize: 14,fontWeight: '600',color: colors.ink },
  input: { minHeight: 48,paddingHorizontal: 16,paddingVertical: 12,borderRadius: 12,borderWidth: 1,borderColor: '#CCD5CD',backgroundColor: '#FCFDFC',color: colors.ink,fontSize: 16 },
  notice: { backgroundColor: colors.pale,borderRadius: 14,padding: 14,color: '#405C49',fontSize: 13,lineHeight: 20 },
  error: { backgroundColor: colors.errorPaper,color: colors.error,padding: 14,borderRadius: 14,lineHeight: 21 },
  photo: { width: '100%',height: 230,borderRadius: 14,backgroundColor: colors.pale,resizeMode: 'cover' },
  thumbnail: { width: 64,height: 72,borderRadius: 10,backgroundColor: colors.pale },
  placeholder: { minHeight: 160,backgroundColor: '#F0F4EF',borderRadius: 16,justifyContent: 'center',alignItems: 'center',gap: 12,padding: 18 },
  divider: { height: 1,backgroundColor: colors.line },empty: { alignItems: 'center',paddingVertical: 24,gap: 12 },
  link: { minHeight: 44,justifyContent: 'center' },linkText: { fontSize: 13,color: colors.green,fontWeight: '600' },
});
