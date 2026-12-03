import React from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { API_URL, type Observation } from '../api';
import {
  GUIDE_LANGUAGES,
  GUIDANCE_LIMITATIONS,
  getAppStrings,
  localizedTreatmentContent,
  readChecklist,
  speakGuidanceText,
  stopGuidanceSpeech,
  symptomCheckAndTiming,
  toggleChecklistIndex,
  treatmentGuidance,
  treatmentVideoPath,
  treatmentVideoSearchUrl,
  type GuideLanguage,
} from '../treatmentGuidance';
import { colors, s } from '../theme';

export function TreatmentGuidance({
  observation,
  language,
  onChangeLanguage,
}: {
  observation: Observation;
  language?: GuideLanguage;
  onChangeLanguage?: (next: GuideLanguage) => void;
}) {
  const guidance = treatmentGuidance(observation);
  const [linkError, setLinkError] = React.useState('');
  const [voiceError, setVoiceError] = React.useState('');
  const [localLang, setLocalLang] = React.useState<GuideLanguage>(language || 'en');
  const [speaking, setSpeaking] = React.useState(false);
  const [checkedSteps, setCheckedSteps] = React.useState<number[]>(() => readChecklist(observation.id));
  const lang = language || localLang;
  const updateLang = (next: GuideLanguage) => {
    setLocalLang(next);
    onChangeLanguage?.(next);
  };

  React.useEffect(() => {
    setCheckedSteps(readChecklist(observation.id));
    setSpeaking(false);
    setVoiceError('');
    return () => {
      stopGuidanceSpeech();
    };
  }, [observation.id]);

  if (!guidance) return null;

  const localized = localizedTreatmentContent(observation.disease, guidance, lang);
  const strings = getAppStrings(lang);
  const checks = !guidance.unavailable ? symptomCheckAndTiming(observation.disease, lang) : null;
  const videoPath = !guidance.unavailable
    ? guidance.dynamic
      ? `/observations/${encodeURIComponent(observation.id)}/treatment-video.mp4`
      : treatmentVideoPath(observation.disease)
    : null;
  const videoUrl = videoPath ? `${API_URL}${videoPath}` : null;
  const youtubeSearchUrl = !guidance.unavailable ? treatmentVideoSearchUrl(observation.disease) : null;
  const canSpeak = Platform.OS !== 'web' || typeof window !== 'undefined';
  const doneCount = checkedSteps.filter(i => i >= 0 && i < localized.steps.length).length;

  function handleSpeakToggle() {
    setVoiceError('');
    if (speaking) {
      stopGuidanceSpeech();
      setSpeaking(false);
      return;
    }
    const text = [localized.summary, ...localized.steps].filter(Boolean).join('. ');
    void speakGuidanceText(text, localized.speechLang, {
      onStart: () => setSpeaking(true),
      onEnd: () => setSpeaking(false),
      onError: reason => {
        setSpeaking(false);
        setVoiceError(reason);
      },
    });
  }

  return (
    <View
      style={{
        backgroundColor: '#F3F7F4',
        borderRadius: 20,
        padding: 18,
        gap: 16,
      }}
    >
      <View style={s.between}>
        <Text style={s.heading}>{localized.heading}</Text>
      </View>

      {!guidance.unavailable && (
        <View style={{ gap: 10 }}>
          <View
            style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}
            accessibilityRole="radiogroup"
            accessibilityLabel="Guidance language"
          >
            {GUIDE_LANGUAGES.map(item => {
              const active = lang === item.code;
              return (
                <Pressable
                  key={item.code}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    stopGuidanceSpeech();
                    setSpeaking(false);
                    setVoiceError('');
                    updateLang(item.code);
                  }}
                  style={{
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                    borderRadius: 10,
                    backgroundColor: active ? colors.green : '#FFFFFF',
                  }}
                >
                  <Text style={{ fontSize: 12.5, fontWeight: '700', color: active ? '#FFFFFF' : colors.ink }}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {canSpeak && (
            <View style={{ gap: 6 }}>
              <Pressable
                accessibilityRole="button"
                onPress={handleSpeakToggle}
                style={({ pressed }) => [
                  {
                    alignSelf: 'flex-start',
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 12,
                    backgroundColor: speaking ? '#9A5B13' : colors.greenDark || colors.green,
                    opacity: pressed ? 0.88 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>
                  {speaking ? `⏹ ${localized.stopLabel}` : `🔊 ${localized.listenLabel}`}
                </Text>
              </Pressable>
              {!!voiceError && <Text style={s.notice}>{voiceError}</Text>}
            </View>
          )}
        </View>
      )}

      {!!localized.summary && <Text style={[s.body, { fontWeight: '500' }]}>{localized.summary}</Text>}

      {checks && (
        <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
          <View style={{ flex: 1, minWidth: 200, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 13, gap: 4 }}>
            <Text style={[s.eyebrow, { color: colors.green }]}>{strings.symptomCheckLabel}</Text>
            <Text style={s.muted}>{checks.symptoms}</Text>
          </View>
          <View style={{ flex: 1, minWidth: 200, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 13, gap: 4 }}>
            <Text style={[s.eyebrow, { color: colors.green }]}>{strings.timingLabel}</Text>
            <Text style={s.muted}>{checks.timing}</Text>
          </View>
        </View>
      )}

      {videoUrl && (
        <View style={{ gap: 8 }}>
          <View style={s.between}>
            <Text style={s.eyebrow}>Treatment video clip</Text>
            <Text style={{ fontSize: 11, fontWeight: '700', color: colors.green }}>Step-by-Step Guide</Text>
          </View>

          {Platform.OS === 'web' ? (
            <View
              style={{
                borderRadius: 16,
                overflow: 'hidden',
                backgroundColor: '#0D2419',
                ...(Platform.OS === 'web'
                  ? ({ boxShadow: '0 10px 28px rgba(13, 36, 25, 0.14)' } as object)
                  : {}),
              }}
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
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setLinkError('');
                void Linking.openURL(videoUrl).catch(() => setLinkError(`Could not open video clip: ${videoUrl}`));
              }}
              style={({ pressed }) => [
                {
                  borderRadius: 16,
                  backgroundColor: '#123F30',
                  paddingVertical: 24,
                  paddingHorizontal: 18,
                  alignItems: 'center',
                  gap: 10,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <View
                style={{
                  width: 52,
                  height: 52,
                  borderRadius: 26,
                  backgroundColor: 'rgba(255,255,255,0.18)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontSize: 22, color: '#FFFFFF', fontWeight: '800', marginLeft: 3 }}>▶</Text>
              </View>
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' }}>
                Play Animated Treatment Video Clip
              </Text>
              <Text style={{ fontSize: 12, color: '#D4E6C9', textAlign: 'center' }}>
                Step-by-step animated MP4 guide for this plant
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {youtubeSearchUrl && (
        <Text
          accessibilityRole="link"
          style={[s.muted, { color: colors.green, textDecorationLine: 'underline', fontWeight: '600' }]}
          onPress={() => {
            setLinkError('');
            void Linking.openURL(youtubeSearchUrl).catch(() =>
              setLinkError(`Could not open tutorial search: ${youtubeSearchUrl}`),
            );
          }}
        >
          Watch university extension video tutorials on YouTube
        </Text>
      )}

      {localized.steps.length > 0 && (
        <View style={{ gap: 8 }}>
          <View style={s.between}>
            <Text style={s.eyebrow}>Action checklist (tap to mark done)</Text>
            {!guidance.unavailable && (
              <Text style={{ fontSize: 12, fontWeight: '700', color: colors.green }}>
                {`${doneCount} / ${localized.steps.length} ${localized.doneSuffix}`}
              </Text>
            )}
          </View>
          {localized.steps.map((step, index) => {
            const done = checkedSteps.includes(index);
            return (
              <Pressable
                key={`${lang}:${index}:${step}`}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done }}
                onPress={() => setCheckedSteps(toggleChecklistIndex(observation.id, index))}
                style={{
                  flexDirection: 'row',
                  alignItems: 'flex-start',
                  gap: 12,
                  backgroundColor: done ? '#E7F2E9' : '#FFFFFF',
                  borderRadius: 14,
                  padding: 13,
                }}
              >
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: done ? colors.green : colors.pale || '#E4F0E7',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginTop: 1,
                  }}
                >
                  <Text style={{ color: done ? '#FFFFFF' : colors.green, fontSize: 12, fontWeight: '800' }}>
                    {done ? '✓' : index + 1}
                  </Text>
                </View>
                <Text
                  style={[
                    s.body,
                    { flex: 1 },
                    done && { textDecorationLine: 'line-through', color: colors.muted },
                  ]}
                >
                  {step}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      <Text style={s.notice}>{GUIDANCE_LIMITATIONS}</Text>

      {!!guidance.prevention?.length && (
        <View style={{ backgroundColor: '#FFFFFF', borderRadius: 14, padding: 14, gap: 6 }}>
          <Text style={[s.eyebrow, { color: colors.green }]}>Prevention steps</Text>
          {guidance.prevention.map((tip, idx) => (
            <Text key={`${observation.id}:prev:${idx}`} style={s.body}>
              • {tip}
            </Text>
          ))}
        </View>
      )}

      {guidance.sources.length > 0 && (
        <View style={{ gap: 6 }}>
          <Text style={s.eyebrow}>Trusted extension sources</Text>
          {guidance.sources.map(source => (
            <Text
              key={source.url}
              accessibilityRole="link"
              style={[s.body, { color: colors.green, fontWeight: '600', textDecorationLine: 'underline' }]}
              onPress={() => {
                setLinkError('');
                void Linking.openURL(source.url).catch(() => setLinkError(`Could not open source: ${source.url}`));
              }}
            >
              {source.title}
            </Text>
          ))}
        </View>
      )}

      {!!linkError && <Text style={s.error}>{linkError}</Text>}
      <Text style={s.muted}>Guidance reviewed 8 October 2026. It does not change the saved model prediction.</Text>
    </View>
  );
}
