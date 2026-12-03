import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Platform, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { getElevation1, getElevation2, getElevation3, useTheme } from '../theme';
import { Icon, IconName } from './Icon';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const BRAND_MARK_IMG = require('../../assets/agrisense-brand-mark.png');
// eslint-disable-next-line @typescript-eslint/no-require-imports
const BRAND_FULL_IMG = require('../../assets/agrisense-logo-full.png');

export function BrandLogo({ size = 24, full = false }: { size?: number; full?: boolean }) {
  return (
    <Image
      accessibilityLabel="AgriSense logo"
      source={full ? BRAND_FULL_IMG : BRAND_MARK_IMG}
      style={
        full
          ? { width: size * 1.17, height: size, resizeMode: 'contain' }
          : { width: size, height: size, resizeMode: 'contain' }
      }
    />
  );
}

export const date = (value: string) => new Date(value).toLocaleString();

export function AnimatedEntrance({
  children,
  delay = 0,
  style,
}: {
  children: React.ReactNode;
  delay?: number;
  style?: object;
}) {
  const { reduceMotion } = useTheme();
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const translateY = useRef(new Animated.Value(reduceMotion ? 0 : 8)).current;

  useEffect(() => {
    if (reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      return;
    }
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 210,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 230,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]).start();
  }, [delay, opacity, reduceMotion, translateY]);

  return (
    <Animated.View style={[{ opacity, transform: [{ translateY }] }, style]}>
      {children}
    </Animated.View>
  );
}

export function GlassCard({
  children,
  variant = 'glass',
  style,
}: {
  children: React.ReactNode;
  variant?: 'glass' | 'soft' | 'elevated';
  style?: object;
}) {
  const { s, isDark, palette } = useTheme();
  const baseStyle =
    variant === 'soft'
      ? s.softCard
      : variant === 'elevated'
        ? [s.card, getElevation3(isDark), { borderColor: palette.glassBorder }]
        : s.card;

  return <View style={[baseStyle, style]}>{children}</View>;
}

export function HairlineDivider() {
  const { s } = useTheme();
  return <View style={s.divider} />;
}

export function ThemePillToggle({ compact = false, single = false }: { compact?: boolean; single?: boolean }) {
  const { isDark, setPreference, toggleDark, palette } = useTheme();
  if (single) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        accessibilityHint="Changes the app color theme between light and dark"
        hitSlop={{ top: 8, bottom: 8, left: 6, right: 6 }}
        onPress={toggleDark}
        style={({ pressed }) => [
          {
            width: 38,
            height: 38,
            borderRadius: 19,
            borderWidth: 1,
            borderColor: palette.line,
            backgroundColor: palette.pillBg,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: pressed ? 0.8 : 1,
            ...getElevation1(isDark),
          },
        ]}
      >
        <Icon name={isDark ? 'sun' : 'moon'} size={17} color={palette.ink} active />
      </Pressable>
    );
  }
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel="Color appearance"
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        padding: 3,
        borderRadius: 999,
        borderWidth: 1,
        borderColor: palette.line,
        backgroundColor: palette.pillBg,
        gap: 2,
        ...getElevation1(isDark),
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Switch to Dark Mode"
        accessibilityState={{ selected: isDark }}
        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
        onPress={() => setPreference('dark')}
        style={({ pressed }) => [
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            minHeight: 36,
            paddingHorizontal: compact ? 9 : 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: isDark ? palette.glassStrong : 'transparent',
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Icon name="moon" size={15} color={isDark ? palette.ink : palette.muted} active={isDark} />
        {!compact && <Text style={{ fontSize: 13, fontWeight: '700', color: isDark ? palette.ink : palette.muted }}>Dark</Text>}
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Switch to Light Mode"
        accessibilityState={{ selected: !isDark }}
        hitSlop={{ top: 6, bottom: 6, left: 4, right: 4 }}
        onPress={() => setPreference('light')}
        style={({ pressed }) => [
          {
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
            minHeight: 36,
            paddingHorizontal: compact ? 9 : 12,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: !isDark ? palette.glassStrong : 'transparent',
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Icon name="sun" size={15} color={!isDark ? palette.ink : palette.muted} active={!isDark} />
        {!compact && <Text style={{ fontSize: 13, fontWeight: '700', color: !isDark ? palette.ink : palette.muted }}>Light</Text>}
      </Pressable>
    </View>
  );
}

export function Button({
  title,
  onPress,
  disabled = false,
  secondary = false,
  compact = false,
  icon,
  iconVariant,
  selected,
  accessibilityLabel,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  compact?: boolean;
  icon?: IconName;
  iconVariant?: 'dashboard';
  selected?: boolean;
  accessibilityLabel?: string;
}) {
  const { s, palette: colors, isDark, reduceMotion } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled, ...(selected === undefined ? {} : { selected }) }}
      android_ripple={!disabled ? { color: secondary ? colors.pale : 'rgba(255,255,255,0.18)' } : undefined}
      hitSlop={compact ? { top: 4, bottom: 4, left: 2, right: 2 } : undefined}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        compact && s.buttonCompact,
        secondary && s.secondary,
        selected && secondary && {
          backgroundColor: colors.pale,
          borderColor: colors.green,
          borderWidth: 1.5,
        },
        selected && !secondary && { borderWidth: 1.5, borderColor: isDark ? colors.leaf : colors.greenDark },
        disabled && s.disabled,
        pressed && !disabled && !reduceMotion && { transform: [{ scale: 0.985 }], opacity: 0.92 },
        pressed && !disabled && reduceMotion && { opacity: 0.88 },
      ]}
    >
      {icon && (
        <Icon
          name={icon}
          variant={iconVariant}
          size={compact ? 16 : 19}
          color={secondary ? (selected ? colors.green : colors.ink) : '#FFFFFF'}
        />
      )}
      <Text
        style={[
          s.buttonText,
          compact && s.buttonCompactText,
          secondary && s.secondaryText,
          selected && secondary && { color: colors.green, fontWeight: '700' },
          { flexShrink: 1 },
        ]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  value,
  setValue,
  numeric = false,
  disabled = false,
  multiline = false,
  maxLength = 100,
}: {
  label: string;
  value: string;
  setValue: (text: string) => void;
  numeric?: boolean;
  disabled?: boolean;
  multiline?: boolean;
  maxLength?: number;
}) {
  const [focused, setFocused] = useState(false);
  const { s, palette: colors, isDark } = useTheme();
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.tertiary}
        style={[
          s.input,
          multiline && { minHeight: 100, textAlignVertical: 'top' },
          focused && {
            borderColor: colors.green,
            borderWidth: 1.5,
            backgroundColor: isDark ? '#0B1711' : colors.white,
            ...(Platform.OS === 'web'
              ? ({
                  boxShadow: isDark
                    ? '0 0 0 3px rgba(140, 224, 154, 0.20)'
                    : '0 0 0 3px rgba(40, 102, 74, 0.16)',
                } as object)
              : {}),
          },
        ]}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!disabled}
        value={value}
        onChangeText={setValue}
        keyboardType={numeric ? 'numbers-and-punctuation' : 'default'}
        maxLength={maxLength}
        multiline={multiline}
      />
    </View>
  );
}

export function Badge({
  children,
  tone = 'green',
}: {
  children: string;
  tone?: 'green' | 'amber' | 'neutral' | 'error';
}) {
  const { s, palette: colors } = useTheme();
  const bg =
    tone === 'amber'
      ? colors.amberPaper
      : tone === 'error'
        ? colors.errorPaper
        : tone === 'neutral'
          ? colors.pillBg
          : colors.pale;
  const fg =
    tone === 'amber'
      ? colors.amber
      : tone === 'error'
        ? colors.error
        : tone === 'neutral'
          ? colors.muted
          : colors.badgeTextGreen;
  const borderColor =
    tone === 'amber'
      ? colors.amberBorder
      : tone === 'error'
        ? colors.errorBorder
        : colors.line;

  return (
    <View style={[s.badge, { backgroundColor: bg, borderColor }]}>
      <Text style={[s.badgeText, { color: fg }]}>{children}</Text>
    </View>
  );
}

export function Title({ title, subtitle }: { title: string; subtitle: string }) {
  const { width } = useWindowDimensions();
  const { s } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text accessibilityRole="header" style={[s.title, width < 420 && { fontSize: 25, lineHeight: 31 }]}>
        {title}
      </Text>
      <Text style={[s.muted, { fontSize: 14.5, lineHeight: 21 }]}>{subtitle}</Text>
    </View>
  );
}

export function Empty({ title, children }: { title: string; children: string }) {
  const { s, palette: colors, isDark } = useTheme();
  return (
    <View style={[s.card, s.empty]}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: colors.pale,
          borderWidth: 1,
          borderColor: colors.line,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
          ...getElevation1(isDark),
        }}
      >
        <Icon name="plants" size={30} color={colors.green} active />
      </View>
      <Text style={s.heading}>{title}</Text>
      <Text style={[s.muted, { textAlign: 'center', maxWidth: 340 }]}>{children}</Text>
    </View>
  );
}
