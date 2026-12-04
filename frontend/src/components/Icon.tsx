import React from 'react';
import { Platform, View } from 'react-native';
import { Circle as NativeCircle, Path as NativePath, Rect as NativeRect, Svg as NativeSvg } from 'react-native-svg';
import { colors } from '../theme';

export type IconName =
  | 'home'
  | 'plants'
  | 'scan'
  | 'history'
  | 'more'
  | 'plus'
  | 'arrow'
  | 'analysis'
  | 'trash'
  | 'sun'
  | 'moon'
  | 'globe'
  | 'speaker'
  | 'stop'
  | 'refresh'
  | 'info'
  | 'sliders';

function renderVectorElements({
  name,
  color,
  active,
  SvgEl,
  PathEl,
  CircleEl,
  RectEl,
  size,
}: {
  name: IconName;
  color: string;
  active: boolean;
  SvgEl: React.ElementType;
  PathEl: React.ElementType;
  CircleEl: React.ElementType;
  RectEl: React.ElementType;
  size: number;
}) {
  const strokeProps = {
    stroke: color,
    strokeWidth: 1.85,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };
  const softFill = active ? color : 'none';
  const fillOpacity = active ? 0.16 : 0;

  let children: React.ReactNode = null;

  if (name === 'home') {
    children = (
      <>
        <PathEl
          d="M3.5 10.6L12 3.5l8.5 7.1V19a1.8 1.8 0 0 1-1.8 1.8H5.3A1.8 1.8 0 0 1 3.5 19v-8.4z"
          {...strokeProps}
          fill={softFill}
          fillOpacity={fillOpacity}
        />
        <PathEl d="M9.5 20.8v-5.6a2.5 2.5 0 0 1 5 0v5.6" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'plants') {
    children = (
      <>
        <PathEl
          d="M12 13.5c0-4.7 3.1-8.2 8-8.2 0 4.9-3.1 8.2-8 8.2z"
          {...strokeProps}
          fill={softFill}
          fillOpacity={fillOpacity}
        />
        <PathEl
          d="M12 15.2c0-3.7-2.6-6.5-6.8-6.5 0 3.9 2.6 6.5 6.8 6.5z"
          {...strokeProps}
          fill={softFill}
          fillOpacity={fillOpacity}
        />
        <PathEl d="M12 20.8v-9.6" {...strokeProps} fill="none" />
        <PathEl d="M12 13.2c1.8-2 3.5-3.4 5.4-4.6" {...strokeProps} strokeWidth={1.5} fill="none" />
      </>
    );
  } else if (name === 'scan') {
    children = (
      <>
        <PathEl d="M4.2 8.2V6.3a2.1 2.1 0 0 1 2.1-2.1h1.9" {...strokeProps} fill="none" />
        <PathEl d="M15.8 4.2h1.9a2.1 2.1 0 0 1 2.1 2.1v1.9" {...strokeProps} fill="none" />
        <PathEl d="M19.8 15.8v1.9a2.1 2.1 0 0 1-2.1 2.1h-1.9" {...strokeProps} fill="none" />
        <PathEl d="M8.2 19.8H6.3a2.1 2.1 0 0 1-2.1-2.1v-1.9" {...strokeProps} fill="none" />
        <CircleEl cx="12" cy="12" r="3.4" {...strokeProps} fill={color} fillOpacity={0.18} />
        <CircleEl cx="12" cy="12" r="1.15" fill={color} />
      </>
    );
  } else if (name === 'history') {
    children = (
      <>
        {active && <CircleEl cx="12" cy="12" r="8.4" fill={color} fillOpacity={0.14} />}
        <PathEl d="M3.8 11.2A8.4 8.4 0 1 1 5.9 18" {...strokeProps} fill="none" />
        <PathEl d="M3.6 7v4.4H8" {...strokeProps} fill="none" />
        <PathEl d="M12 7.8v4.5l3 1.7" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'more') {
    children = (
      <>
        <CircleEl cx="5.5" cy="12" r="1.75" fill={active ? color : 'none'} stroke={color} strokeWidth={1.85} />
        <CircleEl cx="12" cy="12" r="1.75" fill={active ? color : 'none'} stroke={color} strokeWidth={1.85} />
        <CircleEl cx="18.5" cy="12" r="1.75" fill={active ? color : 'none'} stroke={color} strokeWidth={1.85} />
      </>
    );
  } else if (name === 'plus') {
    children = (
      <>
        <PathEl d="M12 5v14" {...strokeProps} fill="none" />
        <PathEl d="M5 12h14" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'arrow') {
    children = <PathEl d="M9 6l6 6-6 6" {...strokeProps} fill="none" />;
  } else if (name === 'analysis') {
    children = (
      <>
        <PathEl
          d="M11 3.2l1.6 4.4L17 9.2l-4.4 1.6L11 15.2l-1.6-4.4L5 9.2l4.4-1.6L11 3.2z"
          {...strokeProps}
          fill={color}
          fillOpacity={0.2}
        />
        <PathEl
          d="M18.2 14.2l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z"
          {...strokeProps}
          strokeWidth={1.6}
          fill={color}
          fillOpacity={0.22}
        />
      </>
    );
  } else if (name === 'trash') {
    children = (
      <>
        <PathEl d="M4.5 7h15" {...strokeProps} fill="none" />
        <PathEl d="M9.2 7V4.8a1.2 1.2 0 0 1 1.2-1.2h3.2a1.2 1.2 0 0 1 1.2 1.2V7" {...strokeProps} fill="none" />
        <PathEl
          d="M6.8 7l.8 11.7a1.7 1.7 0 0 0 1.7 1.6h5.4a1.7 1.7 0 0 0 1.7-1.6L17.2 7"
          {...strokeProps}
          fill={color}
          fillOpacity={0.08}
        />
        <PathEl d="M10.2 10.8v5.8" {...strokeProps} strokeWidth={1.7} fill="none" />
        <PathEl d="M13.8 10.8v5.8" {...strokeProps} strokeWidth={1.7} fill="none" />
      </>
    );
  } else if (name === 'sun') {
    children = (
      <>
        <CircleEl cx="12" cy="12" r="4.2" {...strokeProps} fill={color} fillOpacity={0.18} />
        <PathEl d="M12 2.8v2.1M12 19.1v2.1M4.9 4.9l1.5 1.5M17.6 17.6l1.5 1.5M2.8 12h2.1M19.1 12h2.1M4.9 19.1l1.5-1.5M17.6 6.4l1.5-1.5" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'moon') {
    children = (
      <PathEl
        d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10z"
        {...strokeProps}
        fill={color}
        fillOpacity={0.2}
      />
    );
  } else if (name === 'globe') {
    children = (
      <>
        <CircleEl cx="12" cy="12" r="8.5" {...strokeProps} fill={softFill} fillOpacity={fillOpacity} />
        <PathEl d="M3.8 12h16.4M12 3.5c2.7 2.4 2.7 14.6 0 17M12 3.5c-2.7 2.4-2.7 14.6 0 17" {...strokeProps} strokeWidth={1.65} fill="none" />
      </>
    );
  } else if (name === 'speaker') {
    children = (
      <>
        <PathEl
          d="M11 5.4L6.4 9.1H3.6a.9.9 0 0 0-.9.9v4a.9.9 0 0 0 .9.9h2.8L11 18.6a.6.6 0 0 0 1-.47V5.87a.6.6 0 0 0-1-.47z"
          {...strokeProps}
          fill={color}
          fillOpacity={0.18}
        />
        <PathEl d="M15.4 9.1a4.2 4.2 0 0 1 0 5.8" {...strokeProps} fill="none" />
        <PathEl d="M18.2 6.6a7.7 7.7 0 0 1 0 10.8" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'stop') {
    children = (
      <RectEl
        x="6.5"
        y="6.5"
        width="11"
        height="11"
        rx="2.4"
        {...strokeProps}
        fill={color}
        fillOpacity={0.28}
      />
    );
  } else if (name === 'refresh') {
    children = (
      <>
        <PathEl d="M20 11a8 8 0 0 0-14.2-4.8L4 8" {...strokeProps} fill="none" />
        <PathEl d="M4 4v4h4" {...strokeProps} fill="none" />
        <PathEl d="M4 13a8 8 0 0 0 14.2 4.8L20 16" {...strokeProps} fill="none" />
        <PathEl d="M20 20v-4h-4" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'info') {
    children = (
      <>
        <CircleEl cx="12" cy="12" r="8.6" {...strokeProps} fill={softFill} fillOpacity={fillOpacity} />
        <PathEl d="M12 11.4v4.6" {...strokeProps} fill="none" />
        <CircleEl cx="12" cy="8.2" r="0.9" fill={color} />
      </>
    );
  } else if (name === 'sliders') {
    children = (
      <>
        <PathEl d="M4 8h9M17 8h3M4 16h3M11 16h9" {...strokeProps} fill="none" />
        <CircleEl cx="15" cy="8" r="2.2" {...strokeProps} fill={color} fillOpacity={0.2} />
        <CircleEl cx="9" cy="16" r="2.2" {...strokeProps} fill={color} fillOpacity={0.2} />
      </>
    );
  }

  return React.createElement(
    SvgEl,
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      ...(Platform.OS === 'web' ? { 'aria-hidden': true, style: { display: 'block', flexShrink: 0 } } : {}),
    },
    children,
  );
}

// Crisp vector icons on both Web (inline SVG) and Android/iOS (react-native-svg).
export function BotanicalIllustration({
  color = '#DAEDC5',
  size = 112,
  opacity = 0.24,
}: {
  color?: string;
  size?: number;
  opacity?: number;
}) {
  const SvgEl: React.ElementType = Platform.OS === 'web' ? 'svg' : NativeSvg;
  const PathEl: React.ElementType = Platform.OS === 'web' ? 'path' : NativePath;

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, opacity }}
    >
      <SvgEl
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        {...(Platform.OS === 'web' ? { 'aria-hidden': true, style: { display: 'block' } } : {})}
      >
        <PathEl
          d="M24 108C40 76 62 48 98 18"
          stroke={color}
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <PathEl
          d="M54 64C34 59 24 41 28 22C47 26 62 42 54 64Z"
          stroke={color}
          strokeWidth="2.2"
          fill={color}
          fillOpacity="0.16"
          strokeLinejoin="round"
        />
        <PathEl
          d="M54 64C42 48 35 37 29 24"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <PathEl
          d="M68 50C88 49 102 62 103 82C84 82 69 70 68 50Z"
          stroke={color}
          strokeWidth="2.2"
          fill={color}
          fillOpacity="0.18"
          strokeLinejoin="round"
        />
        <PathEl
          d="M68 50C81 60 91 70 101 80"
          stroke={color}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <PathEl
          d="M78 34C72 22 79 11 93 9C96 22 89 33 78 34Z"
          stroke={color}
          strokeWidth="2"
          fill={color}
          fillOpacity="0.22"
          strokeLinejoin="round"
        />
      </SvgEl>
    </View>
  );
}

export function ScanStepIllustration({
  step,
  forestColor = '#103D2B',
  botanicalColor = '#28664A',
  leafColor = '#DAEDC5',
  cardColor = '#FFFFFF',
  size = 80,
}: {
  step: 'photo' | 'results' | 'care';
  forestColor?: string;
  botanicalColor?: string;
  leafColor?: string;
  cardColor?: string;
  size?: number;
}) {
  const SvgEl: React.ElementType = Platform.OS === 'web' ? 'svg' : NativeSvg;
  const PathEl: React.ElementType = Platform.OS === 'web' ? 'path' : NativePath;
  const CircleEl: React.ElementType = Platform.OS === 'web' ? 'circle' : NativeCircle;
  const RectEl: React.ElementType = Platform.OS === 'web' ? 'rect' : NativeRect;

  let artwork: React.ReactNode = null;

  if (step === 'photo') {
    artwork = (
      <>
        {/* Soft organic agricultural backdrop */}
        <CircleEl cx="44" cy="44" r="39" fill={leafColor} fillOpacity="0.65" />
        <CircleEl cx="44" cy="44" r="31" fill={leafColor} fillOpacity="0.45" />
        {/* Warm sun horizon */}
        <CircleEl cx="60" cy="27" r="4.5" fill={botanicalColor} fillOpacity="0.24" />
        {/* Sleek camera viewfinder brackets */}
        <PathEl
          d="M21 31V24.5A3.5 3.5 0 0 1 24.5 21H31M57 21h6.5A3.5 3.5 0 0 1 67 24.5V31M67 57v6.5A3.5 3.5 0 0 1 63.5 67H57M31 67h-6.5A3.5 3.5 0 0 1 21 63.5V57"
          stroke={forestColor}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {/* Stem & primary leaf */}
        <PathEl
          d="M31 58C31 44 40 32 57 30C56 47 45 58 31 58Z"
          fill={botanicalColor}
          stroke={forestColor}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <PathEl
          d="M31 58C38 50 45 43 54 33"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        <PathEl
          d="M39 49c-.5-3.5-2-6.5-4.5-8.5M45 43c3.5.5 6.2 1.8 8.2 4"
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        {/* Secondary small sprouting leaf */}
        <PathEl
          d="M31 58C26 53 25 46 28 41C33 44 35 51 31 58Z"
          fill={leafColor}
          stroke={forestColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <CircleEl cx="53" cy="54" r="2.2" fill={botanicalColor} fillOpacity="0.45" />
      </>
    );
  } else if (step === 'results') {
    artwork = (
      <>
        <CircleEl cx="44" cy="44" r="39" fill={leafColor} fillOpacity="0.65" />
        <CircleEl cx="44" cy="44" r="31" fill={leafColor} fillOpacity="0.45" />
        {/* Field diagnostic tablet / card */}
        <RectEl
          x="24"
          y="18"
          width="40"
          height="52"
          rx="8"
          fill={cardColor}
          stroke={forestColor}
          strokeWidth="2.2"
        />
        {/* Soft scan screen panel */}
        <RectEl
          x="29"
          y="24"
          width="30"
          height="22"
          rx="4.5"
          fill={leafColor}
          fillOpacity="0.55"
        />
        {/* Leaf inside diagnostic preview */}
        <PathEl
          d="M37 42C36.8 34.5 41.5 29 50 28.5C49.5 36.5 44.5 42 37 42Z"
          fill={botanicalColor}
          stroke={forestColor}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <PathEl d="M37 42C41 38 44.5 34.5 48.5 30.2" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
        {/* AI Sparkle */}
        <PathEl
          d="M54 25.5l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5z"
          fill={forestColor}
        />
        {/* Condition & score bars */}
        <PathEl d="M30 52h18" stroke={forestColor} strokeWidth="2.4" strokeLinecap="round" />
        <PathEl d="M30 58h26" stroke={botanicalColor} strokeOpacity="0.35" strokeWidth="3" strokeLinecap="round" />
        <PathEl d="M30 58h19" stroke={botanicalColor} strokeWidth="3" strokeLinecap="round" />
        <PathEl d="M30 63.5h14" stroke={forestColor} strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      </>
    );
  } else {
    artwork = (
      <>
        <CircleEl cx="44" cy="44" r="39" fill={leafColor} fillOpacity="0.65" />
        <CircleEl cx="44" cy="44" r="31" fill={leafColor} fillOpacity="0.45" />
        {/* Crop protection treatment bottle */}
        <RectEl
          x="25"
          y="32"
          width="27"
          height="35"
          rx="6"
          fill={cardColor}
          stroke={forestColor}
          strokeWidth="2.2"
        />
        <RectEl
          x="32"
          y="23"
          width="13"
          height="9"
          rx="2.5"
          fill={botanicalColor}
          stroke={forestColor}
          strokeWidth="2"
        />
        <PathEl d="M38.5 23v-4h5.5" stroke={forestColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        {/* Botanical emblem on bottle */}
        <PathEl
          d="M34 55C34 48.5 38.5 44 44.5 43.5C44.5 50 40 55 34 55Z"
          fill={botanicalColor}
        />
        <PathEl d="M34 55c2.5-2.5 5-5 8-8" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
        {/* Thriving sprout on the right */}
        <PathEl d="M58 63V48" stroke={forestColor} strokeWidth="2" strokeLinecap="round" />
        <PathEl
          d="M58 51C63 50.5 67 47 67 42.5C62.5 42.5 58.5 46 58 51Z"
          fill={botanicalColor}
          stroke={forestColor}
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        {/* Checkmark badge */}
        <CircleEl cx="59" cy="29" r="9.5" fill={forestColor} stroke={cardColor} strokeWidth="2.4" />
        <PathEl d="M55 29.2l2.6 2.6 5.2-5.4" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </>
    );
  }

  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      <SvgEl
        width={size}
        height={size}
        viewBox="0 0 88 88"
        fill="none"
        {...(Platform.OS === 'web' ? { 'aria-hidden': true, style: { display: 'block' } } : {})}
      >
        {artwork}
      </SvgEl>
    </View>
  );
}

export function Icon({
  name,
  color = colors.green,
  size = 24,
  variant = 'default',
  active = false,
}: {
  name: IconName;
  color?: string;
  size?: number;
  variant?: 'default' | 'dashboard';
  active?: boolean;
}) {
  const isActive = active || variant === 'dashboard';
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
    >
      {Platform.OS === 'web'
        ? renderVectorElements({
            name,
            color,
            active: isActive,
            SvgEl: 'svg',
            PathEl: 'path',
            CircleEl: 'circle',
            RectEl: 'rect',
            size,
          })
        : renderVectorElements({
            name,
            color,
            active: isActive,
            SvgEl: NativeSvg,
            PathEl: NativePath,
            CircleEl: NativeCircle,
            RectEl: NativeRect,
            size,
          })}
    </View>
  );
}
