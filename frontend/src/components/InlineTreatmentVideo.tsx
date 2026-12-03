import React from 'react';
import { Image, Linking, Platform, Pressable, Text, View } from 'react-native';
import { colors as fallbackColors, s as fallbackStyles, useTheme } from '../theme';

type ExpoVideoModule = {
  useVideoPlayer: (source: string, setup?: (player: { loop?: boolean }) => void) => unknown;
  VideoView: React.ComponentType<Record<string, unknown>>;
};

function loadNativeVideo(): ExpoVideoModule | null {
  if (Platform.OS === 'web') return null;
  try {
    if (typeof navigator !== 'undefined' && navigator.product === 'ReactNative') {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const mod = require('expo-video') as Partial<ExpoVideoModule> | undefined;
      if (mod && typeof mod.useVideoPlayer === 'function' && mod.VideoView) {
        return mod as ExpoVideoModule;
      }
    }
  } catch {
    // Fall back gracefully if native module is unavailable in a custom runner.
  }
  return null;
}

function NativeExpoVideoPlayer({
  videoUrl,
  mod,
  onFallbackError,
}: {
  videoUrl: string;
  mod: ExpoVideoModule;
  onFallbackError: (msg: string) => void;
}) {
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  const player = mod.useVideoPlayer(videoUrl, p => {
    p.loop = false;
  });
  const VideoView = mod.VideoView;

  return (
    <View style={{ gap: 8 }}>
      <View
        style={{
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: '#0A1E15',
          borderWidth: 1,
          borderColor: colors.glassBorder || 'rgba(255,255,255,0.2)',
          width: '100%',
          aspectRatio: 16 / 9,
        }}
      >
        <VideoView
          player={player}
          style={{ width: '100%', height: '100%' }}
          nativeControls
          contentFit="contain"
          surfaceType="textureView"
          allowsFullscreen
        />
      </View>
      <Pressable
        accessibilityRole="link"
        onPress={() => {
          void Linking.openURL(videoUrl).catch(() => onFallbackError(`Could not open video clip: ${videoUrl}`));
        }}
        style={{ alignSelf: 'flex-start', paddingVertical: 2 }}
      >
        <Text style={[s.muted, { color: colors.green, fontWeight: '600', textDecorationLine: 'underline' }]}>
          Open video clip in browser player
        </Text>
      </Pressable>
    </View>
  );
}

export function InlineTreatmentVideo({
  videoUrl,
  onError,
}: {
  videoUrl: string;
  onError: (msg: string) => void;
}) {
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const isDark = theme?.isDark || false;

  if (Platform.OS === 'web') {
    return (
      <View
        style={{
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: '#0A1E15',
          borderWidth: 1,
          borderColor: colors.glassBorder || 'rgba(255,255,255,0.2)',
          boxShadow: isDark
            ? '0 14px 36px rgba(0, 0, 0, 0.5)'
            : '0 12px 30px rgba(13, 36, 25, 0.16)',
        } as object}
      >
        {React.createElement('video', {
          controls: true,
          playsInline: true,
          preload: 'metadata',
          src: videoUrl,
          style: {
            width: '100%',
            aspectRatio: '16 / 9',
            display: 'block',
            backgroundColor: '#0A1E15',
          },
        })}
      </View>
    );
  }

  const nativeVideo = loadNativeVideo();
  if (nativeVideo) {
    return <NativeExpoVideoPlayer videoUrl={videoUrl} mod={nativeVideo} onFallbackError={onError} />;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        void Linking.openURL(videoUrl).catch(() => onError(`Could not open video clip: ${videoUrl}`));
      }}
      style={({ pressed }) => [
        {
          borderRadius: 16,
          backgroundColor: '#123F30',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.2)',
          paddingVertical: 22,
          paddingHorizontal: 16,
          alignItems: 'center',
          gap: 10,
          opacity: pressed ? 0.88 : 1,
        },
      ]}
    >
      <View
        style={{
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: 'rgba(255,255,255,0.18)',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontSize: 20, color: '#FFFFFF', fontWeight: '800', marginLeft: 3 }}>▶</Text>
      </View>
      <Text style={{ fontSize: 14.5, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' }}>
        Play Animated Treatment Video Clip
      </Text>
    </Pressable>
  );
}
