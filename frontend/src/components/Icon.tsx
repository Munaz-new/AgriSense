import React from 'react';
import { Platform, View } from 'react-native';
import { Circle as NativeCircle, Path as NativePath, Rect as NativeRect, Svg as NativeSvg } from 'react-native-svg';
import { colors } from '../theme';

export type IconName =
  | 'home'
  | 'plants'
  | 'scan'
  | 'camera'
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

// Official Lucide (MIT) 24x24 geometric icon paths rendered cleanly on Web SVG & react-native-svg.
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
    strokeWidth: active ? 2 : 1.7,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  let children: React.ReactNode = null;

  if (name === 'home') {
    children = (
      <>
        <PathEl d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8" {...strokeProps} fill="none" />
        <PathEl
          d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"
          {...strokeProps}
          fill={active ? color : 'none'}
          fillOpacity={active ? 0.1 : 0}
        />
      </>
    );
  } else if (name === 'plants') {
    children = (
      <>
        <PathEl
          d="M14 9.536V7a4 4 0 0 1 4-4h1.5a.5.5 0 0 1 .5.5V5a4 4 0 0 1-4 4 4 4 0 0 0-4 4c0 2 1 3 1 5a5 5 0 0 1-1 3"
          {...strokeProps}
          fill="none"
        />
        <PathEl
          d="M4 9a5 5 0 0 1 8 4 5 5 0 0 1-8-4"
          {...strokeProps}
          fill={active ? color : 'none'}
          fillOpacity={active ? 0.12 : 0}
        />
        <PathEl d="M5 21h14" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'camera') {
    children = (
      <>
        <PathEl
          d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"
          {...strokeProps}
          fill={active ? color : 'none'}
          fillOpacity={active ? 0.12 : 0}
        />
        <CircleEl cx="12" cy="13" r="3" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'scan') {
    children = (
      <>
        <PathEl d="M17 3h2a2 2 0 0 1 2 2v2" {...strokeProps} fill="none" />
        <PathEl d="M21 17v2a2 2 0 0 1-2 2h-2" {...strokeProps} fill="none" />
        <PathEl d="M3 7V5a2 2 0 0 1 2-2h2" {...strokeProps} fill="none" />
        <PathEl d="M7 21H5a2 2 0 0 1-2-2v-2" {...strokeProps} fill="none" />
        <PathEl d="M7 12h10" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'history') {
    children = (
      <>
        <PathEl d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" {...strokeProps} fill="none" />
        <PathEl d="M3 3v5h5" {...strokeProps} fill="none" />
        <PathEl d="M12 7v5l4 2" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'more') {
    children = (
      <>
        <CircleEl cx="12" cy="12" r="1.25" fill={color} />
        <CircleEl cx="18.5" cy="12" r="1.25" fill={color} />
        <CircleEl cx="5.5" cy="12" r="1.25" fill={color} />
      </>
    );
  } else if (name === 'plus') {
    children = (
      <>
        <PathEl d="M5 12h14" {...strokeProps} fill="none" />
        <PathEl d="M12 5v14" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'arrow') {
    children = <PathEl d="m9 18 6-6-6-6" {...strokeProps} fill="none" />;
  } else if (name === 'analysis') {
    children = (
      <>
        <PathEl
          d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"
          {...strokeProps}
          fill={active ? color : 'none'}
          fillOpacity={active ? 0.14 : 0}
        />
        <PathEl d="M20 2v4" {...strokeProps} fill="none" />
        <PathEl d="M22 4h-4" {...strokeProps} fill="none" />
        <CircleEl cx="4" cy="20" r="2" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'trash') {
    children = (
      <>
        <PathEl d="M3 6h18" {...strokeProps} fill="none" />
        <PathEl d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" {...strokeProps} fill="none" />
        <PathEl d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" {...strokeProps} fill="none" />
        <PathEl d="M10 11v6" {...strokeProps} fill="none" />
        <PathEl d="M14 11v6" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'sun') {
    children = (
      <>
        <CircleEl cx="12" cy="12" r="4" {...strokeProps} fill={active ? color : 'none'} fillOpacity={active ? 0.12 : 0} />
        <PathEl
          d="M12 2v2M12 20v2m-7.07-15.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"
          {...strokeProps}
          fill="none"
        />
      </>
    );
  } else if (name === 'moon') {
    children = (
      <PathEl
        d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"
        {...strokeProps}
        fill={active ? color : 'none'}
        fillOpacity={active ? 0.14 : 0}
      />
    );
  } else if (name === 'globe') {
    children = (
      <>
        <CircleEl cx="12" cy="12" r="10" {...strokeProps} fill="none" />
        <PathEl d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" {...strokeProps} fill="none" />
        <PathEl d="M2 12h20" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'speaker') {
    children = (
      <>
        <PathEl
          d="M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z"
          {...strokeProps}
          fill={active ? color : 'none'}
          fillOpacity={active ? 0.14 : 0}
        />
        <PathEl d="M16 9a5 5 0 0 1 0 6" {...strokeProps} fill="none" />
        <PathEl d="M19.364 18.364a9 9 0 0 0 0-12.728" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'stop') {
    children = (
      <RectEl
        x="6"
        y="6"
        width="12"
        height="12"
        rx="2.5"
        {...strokeProps}
        fill={color}
        fillOpacity={0.2}
      />
    );
  } else if (name === 'refresh') {
    children = (
      <>
        <PathEl d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" {...strokeProps} fill="none" />
        <PathEl d="M21 3v5h-5" {...strokeProps} fill="none" />
        <PathEl d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" {...strokeProps} fill="none" />
        <PathEl d="M3 21v-5h5" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'info') {
    children = (
      <>
        <CircleEl cx="12" cy="12" r="10" {...strokeProps} fill="none" />
        <PathEl d="M12 16v-4" {...strokeProps} fill="none" />
        <CircleEl cx="12" cy="8" r="0.9" fill={color} />
      </>
    );
  } else if (name === 'sliders') {
    children = (
      <>
        <PathEl d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3" {...strokeProps} fill="none" />
        <PathEl d="M14 2v4M8 10v4M16 18v4" {...strokeProps} fill="none" />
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

export function BotanicalIllustration({
  color = '#52AEFF',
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
          d="M55 100A35 35 0 0 1 49 30.5C77.5 25 85 22.4 95 10c5 10 10 20.9 10 40 0 27.5-23.9 50-50 50Z"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <PathEl
          d="M15 105c0-15 9.25-26.8 25.4-30C52.5 72.6 65 65 70 60"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </SvgEl>
    </View>
  );
}

// Minimal single-layer step medallion using authentic Lucide geometric icons.
export function ScanStepIllustration({
  step,
  forestColor = '#0066CC',
  botanicalColor = '#0066CC',
  leafColor = '#E8F2FC',
  borderColor = 'rgba(0, 102, 204, 0.14)',
  size = 60,
}: {
  step: 'photo' | 'results' | 'care';
  forestColor?: string;
  botanicalColor?: string;
  leafColor?: string;
  borderColor?: string;
  cardColor?: string;
  size?: number;
}) {
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.28),
        backgroundColor: leafColor,
        borderWidth: 1,
        borderColor,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon
        name={step === 'photo' ? 'camera' : step === 'results' ? 'analysis' : 'plants'}
        size={Math.round(size * 0.44)}
        color={step === 'results' ? botanicalColor : forestColor}
        active
      />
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
