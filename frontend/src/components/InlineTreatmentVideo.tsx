import React from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { colors, s } from '../theme';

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
          backgroundColor: '#0D2419',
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
  if (Platform.OS === 'web') {
    return (
      <View
        style={{
          borderRadius: 16,
          overflow: 'hidden',
          backgroundColor: '#0D2419',
          boxShadow: '0 10px 28px rgba(13, 36, 25, 0.14)',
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
            backgroundColor: '#0D2419',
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
