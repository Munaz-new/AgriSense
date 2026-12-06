import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { colors as fallbackColors, s as fallbackStyles, type BrandTheme, type ThemePreference, useTheme } from '../theme';
import { Title, Button, Field, BrandLogo } from '../components/UI';
import { BotanicalIllustration, Icon } from '../components/Icon';
import { getAppStrings } from '../treatmentGuidance';

const sections = [
  [
    'About AgriSense',
    'A growing record of your plants',
    'AgriSense is a plant observation journal. Give each physical plant its own profile, save photos and field context, and revisit its history.',
  ],
  [
    'How AgriSense works',
    'From first photo to plant history',
    '1. Open the scanner or tap Quick Scan.\n2. Capture a clear photo or choose from your gallery.\n3. Run 1-step Auto-Diagnose for leaf or fruit checks, or add optional field context.\n4. Review results and watch step-by-step treatment clips.\n5. Revisit each plant dashboard over time.',
  ],
  [
    'Project information',
    'The current stage of the project',
    'AgriSense supports plant records, tomato, multi-crop leaf, and fruit screening, experimental pixel lesion-to-leaf severity measurement, step-by-step treatment guidance clips, and leaf-series health progression when models are available. Screening, scores, and experimental severity estimates remain uncertain and are not clinical diagnoses.',
  ],
  [
    'Help',
    'Photos, records and retries',
    'Use a well-lit JPEG, PNG or WebP photo. File validation does not verify plant content. If a save times out, check history and retry the same save. Exact-image reuse is flagged and is not new progression evidence. Camera access needs permission; you can also select a photo.',
  ],
  [
    'Settings',
    'Connection and storage',
    'Records are stored by your connected AgriSense service. Browser photo drafts can be kept locally and are retained before a save for recovery. Native drafts last only for this app session. There are no cloud accounts or notifications to configure.',
  ],
];

export function MoreScreen({ j }: { j: Journal }) {
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  const isDark = theme?.isDark || false;
  const brandTheme = theme?.brandTheme || 'blue';
  const preference = theme?.preference || 'light';

  const [open, setOpen] = useState<string | null>('About AgriSense');
  const [urlInput, setUrlInput] = useState(j.serverUrl || '');
  const [urlStatus, setUrlStatus] = useState('');
  const [visionKeyInput, setVisionKeyInput] = useState('');
  const [visionStatus, setVisionStatus] = useState('');
  const strings = getAppStrings(j.language || 'en');

  const softSurface = colors.surfaceSoft || '#FAFAFC';
  const pillBg = colors.pillBg || '#FAFAFC';
  const glassBorder = colors.glassBorder || '#DCE5EE';

  return (
    <>
      <Title title="A little more" subtitle="Get to know your plant journal." />
      <View style={s.hero}>
        <View accessible={false} style={{ position: 'absolute', right: -10, top: -6 }}>
          {BotanicalIllustration ? <BotanicalIllustration color={colors.green} size={126} opacity={0.22} /> : null}
        </View>
        <View
          style={{
            paddingHorizontal: 14,
            paddingVertical: 10,
            borderRadius: 16,
            backgroundColor: 'rgba(255,255,255,0.96)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.4)',
            alignSelf: 'flex-start',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {BrandLogo ? <BrandLogo size={68} full /> : <Icon name="plants" size={28} color={colors.green} />}
        </View>
        <Text style={s.heroTitle}>Rooted in observation.</Text>
        <Text style={s.heroBody}>An honest record today. A foundation for understanding tomorrow.</Text>
      </View>

      <View style={s.card}>
        <View style={s.between}>
          <View style={s.flex}>
            <Text style={s.eyebrow}>Appearance</Text>
            <Text style={s.heading}>Theme &amp; Display Mode</Text>
          </View>
        </View>
        <Text style={s.muted}>
          Choose Apple Blue (default) or Botanical Green, and switch between Light, Dark, or System display modes.
        </Text>

        <View style={{ gap: 8 }}>
          <Text style={s.label}>Color Theme</Text>
          <View style={s.wrap} accessibilityRole="radiogroup" accessibilityLabel="Select color accent theme">
            {([
              { id: 'blue', label: 'Apple Blue', swatch: isDark ? '#52AEFF' : '#0066CC' },
              { id: 'green', label: 'Botanical Green', swatch: isDark ? '#5CC98D' : '#1F6E4A' },
            ] as { id: BrandTheme; label: string; swatch: string }[]).map(opt => {
              const active = brandTheme === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Theme: ${opt.label}`}
                  accessibilityState={{ selected: active }}
                  onPress={() => theme?.setBrandTheme?.(opt.id)}
                  style={({ pressed }) => [
                    s.button,
                    s.buttonCompact,
                    s.secondary,
                    active && {
                      backgroundColor: colors.pale,
                      borderColor: colors.green,
                      borderWidth: 1.5,
                    },
                    { opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: opt.swatch,
                    }}
                  />
                  <Text
                    style={[
                      s.buttonText,
                      s.buttonCompactText,
                      s.secondaryText,
                      active && { color: colors.green, fontWeight: '700' },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <Text style={s.label}>Display Mode</Text>
          <View style={s.wrap} accessibilityRole="radiogroup" accessibilityLabel="Select display mode">
            {([
              { id: 'light', label: 'Light', icon: 'sun' as const },
              { id: 'dark', label: 'Dark', icon: 'moon' as const },
              { id: 'system', label: 'System', icon: 'sliders' as const },
            ] as { id: ThemePreference; label: string; icon: 'sun' | 'moon' | 'sliders' }[]).map(opt => {
              const active = preference === opt.id;
              return (
                <Button
                  key={opt.id}
                  title={opt.label}
                  icon={opt.icon}
                  compact
                  selected={active}
                  secondary={!active}
                  onPress={() => theme?.setPreference?.(opt.id)}
                />
              );
            })}
          </View>
        </View>
      </View>

      {sections.map(([title, sub, body]) => {
        const isOpen = open === title;
        return (
          <View style={[s.card, isOpen && { borderColor: glassBorder, backgroundColor: softSurface }]} key={title}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              onPress={() => setOpen(isOpen ? null : title)}
              style={[s.row, { minHeight: 54 }]}
            >
              <View style={s.flex}>
                <Text style={s.heading}>{title}</Text>
                <Text style={s.muted}>{sub}</Text>
              </View>
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: isOpen ? (colors.pale || '#E8F2FC') : pillBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                  transform: [{ rotate: isOpen ? '90deg' : '0deg' }],
                }}
              >
                <Icon name="arrow" size={16} color={isOpen ? colors.green : colors.muted} />
              </View>
            </Pressable>
            {isOpen && (
              <>
                <View style={s.divider} />
                <Text style={s.body}>{body}</Text>
              </>
            )}
            {isOpen && title === 'Settings' && (
              <>
                <View
                  style={{
                    backgroundColor: colors.cardSurface || '#FFFFFF',
                    borderRadius: 14,
                    padding: 13,
                    gap: 8,
                    borderWidth: 1,
                    borderColor: colors.line || 'rgba(15,28,21,0.09)',
                  }}
                >
                  <Text style={s.label}>{strings.startOnScanTitle}</Text>
                  <Text style={s.muted}>{strings.startOnScanDesc}</Text>
                  <Button
                    title={j.startOnScan ? 'Enabled (opens Scanner first)' : 'Disabled (opens Home first)'}
                    secondary={!j.startOnScan}
                    compact
                    onPress={() => j.toggleStartOnScan?.(!j.startOnScan)}
                  />
                </View>
                <View
                  style={{
                    backgroundColor: colors.cardSurface || '#FFFFFF',
                    borderRadius: 14,
                    padding: 13,
                    gap: 8,
                    borderWidth: 1,
                    borderColor: colors.line || 'rgba(15,28,21,0.09)',
                  }}
                >
                  <Text style={s.label}>Backend Server URL</Text>
                  <Text style={s.muted}>
                    Point the app to your hosted HTTPS backend URL (or laptop LAN IP for Wi-Fi testing).
                  </Text>
                  <Field
                    label="Server URL (http:// or https://)"
                    value={urlInput}
                    setValue={setUrlInput}
                    disabled={j.busy}
                    maxLength={200}
                  />
                  <View style={s.wrap}>
                    <Button
                      title="Save & Connect"
                      compact
                      disabled={j.busy || !urlInput.trim()}
                      onPress={() => {
                        setUrlStatus('');
                        void j.updateServerUrl?.(urlInput).then(ok => {
                          if (ok) setUrlStatus('Server URL updated.');
                        });
                      }}
                    />
                    <Button
                      title="Reset to Default"
                      secondary
                      compact
                      disabled={j.busy}
                      onPress={() => {
                        setUrlStatus('');
                        void j.updateServerUrl?.('').then(ok => {
                          if (ok) {
                            setUrlInput(j.serverUrl || '');
                            setUrlStatus('Restored default server URL.');
                          }
                        });
                      }}
                    />
                  </View>
                  {!!urlStatus && <Text style={s.notice}>{urlStatus}</Text>}
                </View>
                <View
                  style={{
                    backgroundColor: colors.cardSurface || '#FFFFFF',
                    borderRadius: 14,
                    padding: 13,
                    gap: 8,
                    borderWidth: 1,
                    borderColor: colors.line || 'rgba(15,28,21,0.09)',
                  }}
                >
                  <Text style={s.label}>Open-World Vision AI (Any Random Plant)</Text>
                  <Text style={s.muted}>
                    {j.health?.vision_ai_configured
                      ? `Active · Gemini (${j.health.vision_model || 'gemini-2.5-flash'}) ${j.health.vision_key_hint ? `[${j.health.vision_key_hint}]` : ''}`
                      : 'Currently using Offline BioCLIP + PlantVillage Fallback. Add a free Gemini API key (aistudio.google.com) for expert diagnosis on any plant species.'}
                  </Text>
                  <Field
                    label="Gemini API Key (AIza...)"
                    value={visionKeyInput}
                    setValue={setVisionKeyInput}
                    disabled={j.busy}
                    maxLength={200}
                  />
                  <View style={s.wrap}>
                    <Button
                      title="Save AI Key"
                      compact
                      disabled={j.busy || !visionKeyInput.trim()}
                      onPress={() => {
                        setVisionStatus('');
                        void j.updateVisionConfig?.(visionKeyInput.trim()).then(ok => {
                          if (ok) {
                            setVisionKeyInput('');
                            setVisionStatus('Open-World Vision AI enabled.');
                          }
                        });
                      }}
                    />
                    {j.health?.vision_ai_configured && (
                      <Button
                        title="Disable Key"
                        secondary
                        compact
                        disabled={j.busy}
                        onPress={() => {
                          setVisionStatus('');
                          void j.updateVisionConfig?.('').then(ok => {
                            if (ok) setVisionStatus('Switched back to Offline BioCLIP Fallback.');
                          });
                        }}
                      />
                    )}
                  </View>
                  {!!visionStatus && <Text style={s.notice}>{visionStatus}</Text>}
                </View>
                <Text style={s.notice}>
                  {j.health
                    ? `Observation service connected · ${j.health.vision_ai_configured ? 'Open-World Gemini Vision AI active' : j.health.open_world_analysis ? 'Open-World BioCLIP + Multi-Crop active' : j.health.capabilities.tomato_analysis ? 'Tomato analysis available' : 'Record-only mode'}`
                    : 'Observation service not connected'}
                </Text>
                <Button title="Check connection" secondary compact disabled={j.busy} onPress={() => void j.refresh()} />
              </>
            )}
          </View>
        );
      })}

      <Text style={[s.muted, { textAlign: 'center' }]}>AgriSense · Your plants, one observation at a time.</Text>
    </>
  );
}
