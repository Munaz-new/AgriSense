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
  size = 64,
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
        <CircleEl cx="32" cy="32" r="28" fill={leafColor} fillOpacity="0.68" />
        {/* Viewfinder brackets */}
        <PathEl
          d="M17 24V19.5A2.5 2.5 0 0 1 19.5 17H24M40 17h4.5A2.5 2.5 0 0 1 47 19.5V24M47 40v4.5A2.5 2.5 0 0 1 44.5 47H40M24 47h-4.5A2.5 2.5 0 0 1 17 44.5V40"
          stroke={forestColor}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Leaf inside viewfinder */}
        <PathEl
          d="M24 40C23.5 30 30 23.5 40 23C39.5 33.5 33 40 24 40Z"
          fill={botanicalColor}
          stroke={forestColor}
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        <PathEl
          d="M24 40C28.5 35.5 33 31 38 25"
          stroke="#FFFFFF"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </>
    );
  } else if (step === 'results') {
    artwork = (
      <>
        <CircleEl cx="32" cy="32" r="28" fill={leafColor} fillOpacity="0.68" />
        {/* Clean diagnostic phone card */}
        <RectEl
          x="19"
          y="14"
          width="26"
          height="36"
          rx="5"
          fill={cardColor}
          stroke={forestColor}
          strokeWidth="2"
        />
        <PathEl
          d="M26 29C26 24.5 29.5 21 34 21C34 25.5 30.5 29 26 29Z"
          fill={botanicalColor}
          stroke={forestColor}
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <CircleEl cx="37" cy="21" r="2.2" fill={botanicalColor} />
        <PathEl d="M24 35.5h16M24 40.5h11" stroke={forestColor} strokeWidth="2" strokeLinecap="round" />
        <PathEl d="M24 44.5h14" stroke={botanicalColor} strokeOpacity="0.45" strokeWidth="2" strokeLinecap="round" />
      </>
    );
  } else {
    artwork = (
      <>
        <CircleEl cx="32" cy="32" r="28" fill={leafColor} fillOpacity="0.68" />
        {/* Care bottle & check badge */}
        <RectEl
          x="21"
          y="23"
          width="19"
          height="24"
          rx="4"
          fill={cardColor}
          stroke={forestColor}
          strokeWidth="2"
        />
        <RectEl
          x="26"
          y="17"
          width="9"
          height="6"
          rx="2"
          fill={botanicalColor}
          stroke={forestColor}
          strokeWidth="1.8"
        />
        <PathEl
          d="M27.5 37.5C27.5 33.5 30.5 30.5 34.5 30.5C34.5 34.5 31.5 37.5 27.5 37.5Z"
          fill={botanicalColor}
        />
        <CircleEl cx="43" cy="40" r="7.5" fill={forestColor} stroke={cardColor} strokeWidth="2" />
        <PathEl d="M39.8 40.2l2.1 2.1 4.2-4.3" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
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
        viewBox="0 0 64 64"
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
