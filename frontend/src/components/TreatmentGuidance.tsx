import React from 'react';
import { Linking, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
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
import { colors as fallbackColors, s as fallbackStyles, useTheme } from '../theme';
import { Icon } from './Icon';
import { InlineTreatmentVideo } from './InlineTreatmentVideo';

export function TreatmentGuidance({
  observation,
  language,
  onChangeLanguage,
}: {
  observation: Observation;
  language?: GuideLanguage;
  onChangeLanguage?: (next: GuideLanguage) => void;
}) {
  const { width } = useWindowDimensions();
  const isPhone = width < 520;
  const isWideSplit = width >= 820;
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  const isDark = theme?.isDark || false;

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

  React.useEffect(() => {
    stopGuidanceSpeech();
    setSpeaking(false);
    setVoiceError('');
  }, [language]);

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

  const softContainer = colors.surfaceSoft || '#F3F7F4';
  const strongSurface = colors.glassStrong || '#FFFFFF';
  const pillSurface = colors.pillBg || '#F3F6F3';
  const borderLine = colors.line || 'rgba(15,28,21,0.09)';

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

  const checklistSection = localized.steps.length > 0 && (
    <View style={{ gap: 8 }}>
      <View style={s.between}>
        <Text style={s.eyebrow}>Action checklist (tap to mark done)</Text>
        {!guidance.unavailable && (
          <View
            style={{
              backgroundColor: colors.pale || '#E3F1E7',
              paddingHorizontal: 10,
              paddingVertical: 3,
              borderRadius: 999,
            }}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.green }}>
              {`${doneCount} / ${localized.steps.length} ${localized.doneSuffix}`}
            </Text>
          </View>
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
            style={({ pressed }) => [
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 12,
                minHeight: 54,
                backgroundColor: done ? (colors.pale || '#E7F2E9') : strongSurface,
                borderRadius: 14,
                paddingHorizontal: 14,
                paddingVertical: 14,
                borderWidth: 1,
                borderColor: done ? colors.green : borderLine,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                backgroundColor: done ? (colors.greenBright || colors.green) : (colors.pale || '#E4F0E7'),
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
  );

  const videoSection = videoUrl && (
    <View style={{ gap: 8 }}>
      <View style={s.between}>
        <Text style={s.eyebrow}>Treatment video clip</Text>
        <Text style={{ fontSize: 11.5, fontWeight: '700', color: colors.green }}>Step-by-Step Guide</Text>
      </View>
      <InlineTreatmentVideo videoUrl={videoUrl} onError={setLinkError} />
      {youtubeSearchUrl && (
        <Text
          accessibilityRole="link"
          style={[s.muted, { color: colors.green, textDecorationLine: 'underline', fontWeight: '600', paddingTop: 2 }]}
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
  );

  return (
    <View style={{ gap: isPhone ? 14 : 16 }}>
      <View style={s.divider} />

      <View style={{ flexDirection: isPhone ? 'column' : 'row', alignItems: isPhone ? 'flex-start' : 'center', justifyContent: 'space-between', gap: 10 }}>
        <View style={{ flex: isPhone ? undefined : 1, gap: 2 }}>
          <Text style={s.eyebrow}>Care plan</Text>
          <Text style={[s.heading, { fontSize: 18 }]}>{localized.heading}</Text>
        </View>

        {!guidance.unavailable && canSpeak && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={speaking ? localized.stopLabel : localized.listenLabel}
            accessibilityState={{ selected: speaking }}
            onPress={handleSpeakToggle}
            style={({ pressed }) => [
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
                minHeight: 48,
                paddingHorizontal: 16,
                paddingVertical: 10,
                borderRadius: 999,
                borderWidth: 1,
                borderColor: speaking ? (colors.amberBorder || '#F3D2A2') : 'rgba(255,255,255,0.2)',
                backgroundColor: speaking ? (colors.amber || '#9A5B13') : (colors.greenBright || colors.green),
                opacity: pressed ? 0.88 : 1,
              },
            ]}
          >
            <Icon name={speaking ? 'stop' : 'speaker'} size={17} color="#FFFFFF" active />
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#FFFFFF' }}>
              {speaking ? localized.stopLabel : localized.listenLabel}
            </Text>
          </Pressable>
        )}
      </View>

      {!!voiceError && <Text style={s.notice}>{voiceError}</Text>}

      {!guidance.unavailable && (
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
                style={({ pressed }) => [
                  {
                    minHeight: 44,
                    justifyContent: 'center',
                    paddingHorizontal: 14,
                    paddingVertical: 8,
                    borderRadius: 999,
                    borderWidth: 1,
                    borderColor: active ? colors.green : borderLine,
                    backgroundColor: active ? (isDark ? colors.greenBright || colors.green : colors.green) : pillSurface,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: '700', color: active ? '#FFFFFF' : colors.ink }}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      )}

      {!!localized.summary && (
        <Text style={[s.body, { fontWeight: '500', lineHeight: 22 }]}>{localized.summary}</Text>
      )}

      {checks && (
        <View style={{ flexDirection: isPhone ? 'column' : 'row', gap: 10 }}>
          <View style={{ flex: isPhone ? undefined : 1, backgroundColor: softContainer, borderRadius: 14, padding: 14, gap: 5, borderWidth: 1, borderColor: borderLine }}>
            <Text style={[s.eyebrow, { color: colors.green }]}>{strings.symptomCheckLabel}</Text>
            <Text style={s.muted}>{checks.symptoms}</Text>
          </View>
          <View style={{ flex: isPhone ? undefined : 1, backgroundColor: softContainer, borderRadius: 14, padding: 14, gap: 5, borderWidth: 1, borderColor: borderLine }}>
            <Text style={[s.eyebrow, { color: colors.green }]}>{strings.timingLabel}</Text>
            <Text style={s.muted}>{checks.timing}</Text>
          </View>
        </View>
      )}

      {isWideSplit && videoSection && checklistSection ? (
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 16 }}>
          <View style={{ flex: 1.05, minWidth: 0 }}>{videoSection}</View>
          <View style={{ flex: 1, minWidth: 0 }}>{checklistSection}</View>
        </View>
      ) : (
        <>
          {videoSection}
          {!videoUrl && youtubeSearchUrl && (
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
          {checklistSection}
        </>
      )}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 10,
          backgroundColor: softContainer,
          borderRadius: 12,
          padding: 13,
          borderWidth: 1,
          borderColor: borderLine,
        }}
      >
        <View style={{ paddingTop: 2 }}>
          <Icon name="info" size={16} color={colors.muted} />
        </View>
        <Text style={[s.muted, { flex: 1, fontSize: 12.5, lineHeight: 19 }]}>{GUIDANCE_LIMITATIONS}</Text>
      </View>

      {!!guidance.prevention?.length && (
        <View style={{ backgroundColor: softContainer, borderRadius: 14, padding: 14, gap: 6, borderWidth: 1, borderColor: borderLine }}>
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
