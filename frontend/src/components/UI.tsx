import React, { useState } from 'react';
import { Platform, Pressable, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { s, colors } from '../theme';
import { Icon, IconName } from './Icon';

export const date = (value: string) => new Date(value).toLocaleString();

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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled, ...(selected === undefined ? {} : { selected }) }}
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
        selected && !secondary && { borderWidth: 1.5, borderColor: colors.greenDark || colors.green },
        disabled && s.disabled,
        pressed && !disabled && { transform: [{ scale: 0.98 }], opacity: 0.9 },
      ]}
    >
      {icon && (
        <Icon
          name={icon}
          variant={iconVariant}
          size={compact ? 16 : 19}
          color={secondary ? (selected ? colors.green : colors.ink) : '#FFF'}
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
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#89958D"
        style={[
          s.input,
          multiline && { minHeight: 96, textAlignVertical: 'top' },
          focused && {
            borderColor: colors.green,
            borderWidth: 2,
            backgroundColor: colors.white,
            ...(Platform.OS === 'web'
              ? ({ boxShadow: '0 0 0 3px rgba(23, 89, 62, 0.12)' } as object)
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
  const bg =
    tone === 'amber'
      ? colors.amberPaper
      : tone === 'error'
        ? colors.errorPaper
        : tone === 'neutral'
          ? '#EEF2EE'
          : colors.pale;
  const fg =
    tone === 'amber'
      ? colors.amber
      : tone === 'error'
        ? colors.error
        : tone === 'neutral'
          ? colors.muted
          : colors.green;

  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      <Text style={[s.badgeText, { color: fg }]}>{children}</Text>
    </View>
  );
}

export function Title({ title, subtitle }: { title: string; subtitle: string }) {
  const { width } = useWindowDimensions();
  return (
    <View style={{ gap: 6 }}>
      <Text accessibilityRole="header" style={[s.title, width < 420 && { fontSize: 27, lineHeight: 32 }]}>
        {title}
      </Text>
      <Text style={[s.muted, { fontSize: 14.5, lineHeight: 21 }]}>{subtitle}</Text>
    </View>
  );
}

export function Empty({ title, children }: { title: string; children: string }) {
  return (
    <View style={[s.card, s.empty]}>
      <View
        style={{
          width: 60,
          height: 60,
          borderRadius: 20,
          backgroundColor: colors.pale,
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
        }}
      >
        <Icon name="plants" size={30} />
      </View>
      <Text style={s.heading}>{title}</Text>
      <Text style={[s.muted, { textAlign: 'center', maxWidth: 340 }]}>{children}</Text>
    </View>
  );
}
