import React from 'react';
import { Linking, Platform, Pressable, Text, View } from 'react-native';
import { API_URL, type Observation } from '../api';
import {
  GUIDE_LANGUAGES,
  GUIDANCE_LIMITATIONS,
  localizedTreatmentContent,
  readChecklist,
  speakGuidanceText,
  stopGuidanceSpeech,
  toggleChecklistIndex,
  treatmentGuidance,
  treatmentVideoPath,
  treatmentVideoSearchUrl,
  type GuideLanguage,
} from '../treatmentGuidance';
import { colors, s } from '../theme';

export function TreatmentGuidance({ observation }: { observation: Observation }) {
  const guidance = treatmentGuidance(observation);
  const [linkError, setLinkError] = React.useState('');
  const [lang, setLang] = React.useState<GuideLanguage>('en');
  const [speaking, setSpeaking] = React.useState(false);
  const [checkedSteps, setCheckedSteps] = React.useState<number[]>(() => readChecklist(observation.id));

  React.useEffect(() => {
    setCheckedSteps(readChecklist(observation.id));
    setSpeaking(false);
    return () => {
      stopGuidanceSpeech();
    };
  }, [observation.id]);

  if (!guidance) return null;

  const localized = localizedTreatmentContent(observation.disease, guidance, lang);
  const videoPath = !guidance.unavailable ? treatmentVideoPath(observation.disease) : null;
  const videoUrl = videoPath ? `${API_URL}${videoPath}` : null;
  const youtubeSearchUrl = !guidance.unavailable ? treatmentVideoSearchUrl(observation.disease) : null;
  const canSpeak = Platform.OS === 'web' && typeof window !== 'undefined' && 'speechSynthesis' in window;
  const doneCount = checkedSteps.filter(i => i >= 0 && i < localized.steps.length).length;

  function handleSpeakToggle() {
    if (speaking) {
      stopGuidanceSpeech();
      setSpeaking(false);
      return;
    }
    const text = [localized.summary, ...localized.steps].filter(Boolean).join('. ');
    const started = speakGuidanceText(text, localized.speechLang, () => setSpeaking(false));
    setSpeaking(started);
  }

  return (
    <View
      style={{
        backgroundColor: '#F2F8F3',
        borderRadius: 18,
        padding: 18,
        gap: 14,
        borderWidth: 1,
        borderColor: '#CBE0D2',
      }}
    >
      <View style={s.between}>
        <Text style={s.heading}>{localized.heading}</Text>
      </View>

      {!guidance.unavailable && (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }} accessibilityRole="radiogroup" accessibilityLabel="Guidance language">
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
                    setLang(item.code);
                  }}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 9999,
                    backgroundColor: active ? colors.green : '#FFFFFF',
                    borderWidth: 1,
                    borderColor: active ? colors.green : '#CBE0D2',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFFFFF' : colors.green }}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {canSpeak && (
            <Pressable
              accessibilityRole="button"
              onPress={handleSpeakToggle}
              style={{
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: 9999,
                backgroundColor: speaking ? '#9A5B13' : '#FFFFFF',
                borderWidth: 1,
                borderColor: speaking ? '#9A5B13' : colors.green,
              }}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: speaking ? '#FFFFFF' : colors.green }}>
                {speaking ? `⏹ ${localized.stopLabel}` : `🔊 ${localized.listenLabel}`}
              </Text>
            </Pressable>
          )}
        </View>
      )}

      {!!localized.summary && <Text style={s.body}>{localized.summary}</Text>}

      {videoUrl && (
        <View
          style={{
            backgroundColor: '#123D2B',
            borderRadius: 16,
            padding: 14,
            gap: 10,
          }}
        >
          <View style={s.between}>
            <Text style={[s.eyebrow, { color: '#C6DEC9' }]}>Treatment video clip</Text>
            <View
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                paddingHorizontal: 9,
                paddingVertical: 3,
                borderRadius: 9999,
              }}
            >
              <Text style={{ color: '#EAF4EC', fontSize: 10.5, fontWeight: '700' }}>Visual Guide</Text>
            </View>
          </View>

          {Platform.OS === 'web' ? (
            React.createElement('video', {
              controls: true,
              playsInline: true,
              preload: 'metadata',
              src: videoUrl,
              style: {
                width: '100%',
                borderRadius: 12,
                backgroundColor: '#0E2D20',
                maxHeight: 280,
                display: 'block',
              },
            })
          ) : (
            <Text
              accessibilityRole="link"
              style={[s.body, { color: '#FFFFFF', fontWeight: '700', textDecorationLine: 'underline' }]}
              onPress={() => {
                setLinkError('');
                void Linking.openURL(videoUrl).catch(() => setLinkError(`Could not open video clip: ${videoUrl}`));
              }}
            >
              Play treatment video clip
            </Text>
          )}

          {youtubeSearchUrl && (
            <Text
              accessibilityRole="link"
              style={[s.muted, { color: '#D7E7DC', textDecorationLine: 'underline', fontWeight: '600' }]}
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
        </View>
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
                  gap: 10,
                  backgroundColor: done ? '#EBF5ED' : '#FFFFFF',
                  borderRadius: 14,
                  padding: 12,
                  borderWidth: 1,
                  borderColor: done ? colors.green : '#D8E7DC',
                }}
              >
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    backgroundColor: done ? colors.green : colors.pale || '#E3EFE7',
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
