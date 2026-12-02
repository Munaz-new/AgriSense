import React from 'react';
import { Platform, View } from 'react-native';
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

function WebSvg({
  name,
  color,
  size,
  active,
}: {
  name: IconName;
  color: string;
  size: number;
  active: boolean;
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
        <path
          d="M3.5 10.6L12 3.5l8.5 7.1V19a1.8 1.8 0 0 1-1.8 1.8H5.3A1.8 1.8 0 0 1 3.5 19v-8.4z"
          {...strokeProps}
          fill={softFill}
          fillOpacity={fillOpacity}
        />
        <path d="M9.5 20.8v-5.6a2.5 2.5 0 0 1 5 0v5.6" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'plants') {
    children = (
      <>
        <path
          d="M12 13.5c0-4.7 3.1-8.2 8-8.2 0 4.9-3.1 8.2-8 8.2z"
          {...strokeProps}
          fill={softFill}
          fillOpacity={fillOpacity}
        />
        <path
          d="M12 15.2c0-3.7-2.6-6.5-6.8-6.5 0 3.9 2.6 6.5 6.8 6.5z"
          {...strokeProps}
          fill={softFill}
          fillOpacity={fillOpacity}
        />
        <path d="M12 20.8v-9.6" {...strokeProps} fill="none" />
        <path d="M12 13.2c1.8-2 3.5-3.4 5.4-4.6" {...strokeProps} strokeWidth={1.5} fill="none" />
      </>
    );
  } else if (name === 'scan') {
    children = (
      <>
        <path d="M4.2 8.2V6.3a2.1 2.1 0 0 1 2.1-2.1h1.9" {...strokeProps} fill="none" />
        <path d="M15.8 4.2h1.9a2.1 2.1 0 0 1 2.1 2.1v1.9" {...strokeProps} fill="none" />
        <path d="M19.8 15.8v1.9a2.1 2.1 0 0 1-2.1 2.1h-1.9" {...strokeProps} fill="none" />
        <path d="M8.2 19.8H6.3a2.1 2.1 0 0 1-2.1-2.1v-1.9" {...strokeProps} fill="none" />
        <circle
          cx="12"
          cy="12"
          r="3.4"
          {...strokeProps}
          fill={color}
          fillOpacity={0.18}
        />
        <circle cx="12" cy="12" r="1.15" fill={color} />
      </>
    );
  } else if (name === 'history') {
    children = (
      <>
        {active && <circle cx="12" cy="12" r="8.4" fill={color} fillOpacity={0.14} />}
        <path d="M3.8 11.2A8.4 8.4 0 1 1 5.9 18" {...strokeProps} fill="none" />
        <path d="M3.6 7v4.4H8" {...strokeProps} fill="none" />
        <path d="M12 7.8v4.5l3 1.7" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'more') {
    children = (
      <>
        <circle
          cx="5.5"
          cy="12"
          r="1.75"
          fill={active ? color : 'none'}
          stroke={color}
          strokeWidth={1.85}
        />
        <circle
          cx="12"
          cy="12"
          r="1.75"
          fill={active ? color : 'none'}
          stroke={color}
          strokeWidth={1.85}
        />
        <circle
          cx="18.5"
          cy="12"
          r="1.75"
          fill={active ? color : 'none'}
          stroke={color}
          strokeWidth={1.85}
        />
      </>
    );
  } else if (name === 'plus') {
    children = (
      <>
        <path d="M12 5v14" {...strokeProps} fill="none" />
        <path d="M5 12h14" {...strokeProps} fill="none" />
      </>
    );
  } else if (name === 'arrow') {
    children = <path d="M9 6l6 6-6 6" {...strokeProps} fill="none" />;
  } else if (name === 'analysis') {
    children = (
      <>
        <path
          d="M11 3.2l1.6 4.4L17 9.2l-4.4 1.6L11 15.2l-1.6-4.4L5 9.2l4.4-1.6L11 3.2z"
          {...strokeProps}
          fill={color}
          fillOpacity={0.2}
        />
        <path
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
        <path d="M4.5 7h15" {...strokeProps} fill="none" />
        <path d="M9.2 7V4.8a1.2 1.2 0 0 1 1.2-1.2h3.2a1.2 1.2 0 0 1 1.2 1.2V7" {...strokeProps} fill="none" />
        <path
          d="M6.8 7l.8 11.7a1.7 1.7 0 0 0 1.7 1.6h5.4a1.7 1.7 0 0 0 1.7-1.6L17.2 7"
          {...strokeProps}
          fill={color}
          fillOpacity={0.08}
        />
        <path d="M10.2 10.8v5.8" {...strokeProps} strokeWidth={1.7} fill="none" />
        <path d="M13.8 10.8v5.8" {...strokeProps} strokeWidth={1.7} fill="none" />
      </>
    );
  }

  return React.createElement(
    'svg',
    {
      width: size,
      height: size,
      viewBox: '0 0 24 24',
      fill: 'none',
      'aria-hidden': true,
      style: { display: 'block', flexShrink: 0 },
    },
    children,
  );
}

// Crisp vector icons on web, with clean React Native geometric primitives on native.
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
  if (Platform.OS === 'web') {
    return (
      <View
        accessible={false}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}
      >
        <WebSvg name={name} color={color} size={size} active={active || variant === 'dashboard'} />
      </View>
    );
  }

  if (variant === 'dashboard') return <DashboardIcon name={name} color={color} size={size} />;
  const line = { position: 'absolute' as const, backgroundColor: color, borderRadius: 2 };
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      {name === 'plants' && (
        <>
          <View
            style={{
              position: 'absolute',
              width: size * 0.48,
              height: size * 0.65,
              left: size * 0.4,
              top: 1,
              borderWidth: 2,
              borderColor: color,
              borderTopLeftRadius: size,
              borderBottomRightRadius: size,
              transform: [{ rotate: '15deg' }],
            }}
          />
          <View
            style={[
              line,
              { width: 2, height: size * 0.7, left: size * 0.45, top: size * 0.3, transform: [{ rotate: '28deg' }] },
            ]}
          />
          <View
            style={{
              position: 'absolute',
              width: size * 0.4,
              height: size * 0.3,
              left: 0,
              top: size * 0.4,
              borderWidth: 2,
              borderColor: color,
              borderTopRightRadius: size,
              borderBottomLeftRadius: size,
            }}
          />
        </>
      )}
      {name === 'home' && (
        <>
          <View
            style={{
              position: 'absolute',
              width: size * 0.55,
              height: size * 0.55,
              borderLeftWidth: 2,
              borderTopWidth: 2,
              borderColor: color,
              left: size * 0.22,
              top: size * 0.12,
              transform: [{ rotate: '45deg' }],
            }}
          />
          <View
            style={{
              position: 'absolute',
              width: size * 0.65,
              height: size * 0.52,
              borderWidth: 2,
              borderTopWidth: 0,
              borderColor: color,
              left: size * 0.18,
              bottom: 1,
              borderRadius: 2,
            }}
          />
        </>
      )}
      {name === 'scan' && (
        <>
          <View
            style={{
              position: 'absolute',
              left: 1,
              right: 1,
              top: 4,
              bottom: 2,
              borderWidth: 2,
              borderColor: color,
              borderRadius: 5,
            }}
          />
          <View
            style={{
              position: 'absolute',
              left: size * 0.34,
              top: size * 0.38,
              width: size * 0.33,
              height: size * 0.33,
              borderWidth: 2,
              borderColor: color,
              borderRadius: size,
            }}
          />
          <View style={[line, { width: size * 0.35, height: 3, left: size * 0.33, top: 1 }]} />
        </>
      )}
      {name === 'history' && (
        <>
          <View style={{ position: 'absolute', inset: 1, borderWidth: 2, borderColor: color, borderRadius: size }} />
          <View style={[line, { width: 2, height: size * 0.35, top: size * 0.2, left: size * 0.48 }]} />
          <View style={[line, { height: 2, width: size * 0.25, top: size * 0.5, left: size * 0.48 }]} />
        </>
      )}
      {name === 'more' &&
        [0, 1, 2].map(i => (
          <View key={i} style={[line, { width: 4, height: 4, top: size / 2 - 2, left: (i * (size - 4)) / 2 }]} />
        ))}
      {name === 'plus' && (
        <>
          <View style={[line, { width: 2, height: size * 0.7, left: size / 2 - 1, top: size * 0.15 }]} />
          <View style={[line, { height: 2, width: size * 0.7, top: size / 2 - 1, left: size * 0.15 }]} />
        </>
      )}
      {name === 'arrow' && (
        <View
          style={{
            position: 'absolute',
            width: size * 0.4,
            height: size * 0.4,
            borderTopWidth: 2,
            borderRightWidth: 2,
            borderColor: color,
            transform: [{ rotate: '45deg' }],
            top: size * 0.3,
            left: size * 0.2,
          }}
        />
      )}
      {name === 'trash' && (
        <>
          <View style={[line, { width: size * 0.62, height: 2, left: size * 0.19, top: size * 0.25 }]} />
          <View style={[line, { width: size * 0.28, height: 2, left: size * 0.36, top: size * 0.12 }]} />
          <View
            style={{
              position: 'absolute',
              width: size * 0.48,
              height: size * 0.53,
              left: size * 0.26,
              top: size * 0.35,
              borderWidth: 1.7,
              borderColor: color,
              borderTopWidth: 0,
              borderBottomLeftRadius: 3,
              borderBottomRightRadius: 3,
            }}
          />
          <View style={[line, { width: 1.5, height: size * 0.27, left: size * 0.43, top: size * 0.48 }]} />
          <View style={[line, { width: 1.5, height: size * 0.27, left: size * 0.57, top: size * 0.48 }]} />
        </>
      )}
    </View>
  );
}

function DashboardIcon({ name, color, size }: { name: IconName; color: string; size: number }) {
  const weight = Math.max(1.5, size * 0.078);
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    const length = Math.hypot(x2 - x1, y2 - y1);
    return {
      position: 'absolute' as const,
      width: length,
      height: weight,
      left: (x1 + x2 - length) / 2,
      top: (y1 + y2 - weight) / 2,
      backgroundColor: color,
      borderRadius: weight / 2,
      transform: [{ rotate: `${Math.atan2(y2 - y1, x2 - x1)}rad` }],
    };
  };
  const circle = (left: number, top: number, diameter: number, filled = false) => ({
    position: 'absolute' as const,
    left,
    top,
    width: diameter,
    height: diameter,
    borderRadius: diameter / 2,
    borderWidth: filled ? 0 : weight,
    borderColor: color,
    backgroundColor: filled ? color : 'transparent',
  });
  const k = size / 24;
  const p = (n: number) => n * k;
  const mark = (a: number, b: number, c: number, d: number) => (
    <View key={`${a}-${b}-${c}-${d}`} style={line(p(a), p(b), p(c), p(d))} />
  );
  return (
    <View
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size }}
    >
      {name === 'home' && (
        <>
          {mark(3.5, 11, 12, 3.5)}
          {mark(12, 3.5, 20.5, 11)}
          {mark(5.5, 10, 5.5, 20)}
          {mark(18.5, 10, 18.5, 20)}
          {mark(5.5, 20, 18.5, 20)}
          {mark(10, 20, 10, 14.5)}
          {mark(10, 14.5, 14, 14.5)}
          {mark(14, 14.5, 14, 20)}
        </>
      )}
      {name === 'plants' && (
        <>
          <View
            style={{
              position: 'absolute',
              width: p(12),
              height: p(17),
              left: p(7),
              top: p(1.5),
              borderWidth: weight,
              borderColor: color,
              borderTopLeftRadius: p(12),
              borderBottomRightRadius: p(12),
              transform: [{ rotate: '25deg' }],
            }}
          />
          {mark(5.5, 21, 18.5, 4.5)}
          {mark(9, 16, 7, 11)}
          {mark(13, 12, 17, 11)}
        </>
      )}
      {name === 'scan' && (
        <>
          {mark(8, 3.5, 4, 3.5)}
          {mark(4, 3.5, 4, 8)}
          {mark(16, 3.5, 20, 3.5)}
          {mark(20, 3.5, 20, 8)}
          {mark(4, 16, 4, 20.5)}
          {mark(4, 20.5, 8, 20.5)}
          {mark(16, 20.5, 20, 20.5)}
          {mark(20, 16, 20, 20.5)}
          <View style={circle(p(9.1), p(9.1), p(5.8))} />
        </>
      )}
      {name === 'history' && (
        <>
          <View
            style={{
              position: 'absolute',
              left: p(2.5),
              top: p(2.5),
              width: p(19),
              height: p(19),
              borderWidth: weight,
              borderColor: color,
              borderRadius: p(9.5),
            }}
          />
          {mark(12, 6.5, 12, 12)}
          {mark(12, 12, 16, 14.5)}
        </>
      )}
      {name === 'analysis' && (
        <>
          {mark(12, 12, 6, 6)}
          {mark(12, 12, 18, 6)}
          {mark(12, 12, 6, 18)}
          {mark(12, 12, 18, 18)}
          <View style={circle(p(9.5), p(9.5), p(5))} />
          <View style={circle(p(3.5), p(3.5), p(5))} />
          <View style={circle(p(15.5), p(3.5), p(5))} />
          <View style={circle(p(3.5), p(15.5), p(5))} />
          <View style={circle(p(15.5), p(15.5), p(5))} />
        </>
      )}
      {name === 'more' &&
        [0, 1, 2].map(i => <View key={i} style={circle(p(4 + i * 8), p(10), p(4), true)} />)}
      {name === 'plus' && (
        <>
          {mark(12, 4, 12, 20)}
          {mark(4, 12, 20, 12)}
        </>
      )}
      {name === 'arrow' && (
        <>
          {mark(5, 12, 19, 12)}
          {mark(13, 6, 19, 12)}
          {mark(19, 12, 13, 18)}
        </>
      )}
    </View>
  );
}
