import React from 'react';
import { Platform, View } from 'react-native';
import { Circle as NativeCircle, Path as NativePath, Svg as NativeSvg } from 'react-native-svg';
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
  | 'trash';

function renderVectorElements({
  name,
  color,
  active,
  SvgEl,
  PathEl,
  CircleEl,
  size,
}: {
  name: IconName;
  color: string;
  active: boolean;
  SvgEl: React.ElementType;
  PathEl: React.ElementType;
  CircleEl: React.ElementType;
  size: number;
}) {
  const strokeProps = {
    stroke: color,
    strokeWidth: 1.9,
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

// Studio vector icons on both Web (inline SVG) and Android/iOS (react-native-svg).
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
            size,
          })
        : renderVectorElements({
            name,
            color,
            active: isActive,
            SvgEl: NativeSvg,
            PathEl: NativePath,
            CircleEl: NativeCircle,
            size,
          })}
    </View>
  );
}
