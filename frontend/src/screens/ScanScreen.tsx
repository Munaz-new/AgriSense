import React, { useState } from 'react';
import { canAnalyzeCrop, isApple, isTomato } from '../recordState';
import { Image, Platform, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { API_URL, SoilCondition } from '../api';
import { colors as fallbackColors, getProductPhotoShadow, s as fallbackStyles, useTheme } from '../theme';
import { Button, Field, Badge } from '../components/UI';
import { PlantPicker } from '../components/PlantPicker';
import { Icon } from '../components/Icon';
import { getAppStrings } from '../treatmentGuidance';

export function ScanScreen({ j }: { j: Journal }) {
  const { width } = useWindowDimensions();
  const isPhone = width < 460;
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  const isDark = theme?.isDark || false;
  const [cropOverrideOpen, setCropOverrideOpen] = useState(false);
  const strings = getAppStrings(j.language || 'en');

  const paleSurface = colors.pale || '#F1F7F2';
  const softSurface = colors.surfaceSoft || '#F6F8F5';
  const strongSurface = colors.glassStrong || '#FFFFFF';
  const borderLine = colors.line || '#DCE3DA';
  const glassBorder = colors.glassBorder || '#CBE0D2';

  return (
    <>
      {j.draftAvailable && !j.image && (
        <View style={[s.card, { borderColor: glassBorder, backgroundColor: paleSurface }]}>
          <Text style={s.eyebrow}>Saved browser draft</Text>
          <Text style={s.heading}>A draft is saved on this browser</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <View style={{ flex: 1, minWidth: 180 }}>
              <Button title="Restore saved draft" disabled={j.busy} onPress={() => void j.restoreDraft()} />
            </View>
            <View style={{ flex: 1, minWidth: 180 }}>
              <Button title="Discard local recovery copy" secondary disabled={j.busy} onPress={j.forgetStoredDraft} />
            </View>
          </View>
        </View>
      )}

      {!!j.draftMessage && (
        <Text accessibilityLiveRegion="polite" style={s.notice}>
          {j.draftMessage}
        </Text>
      )}

      <View style={s.card}>
        <View style={s.between}>
          <Text style={s.eyebrow}>01 / Plant scanner</Text>
          {j.image && <Badge>Photo ready</Badge>}
        </View>

        {j.image ? (
          <View style={[{ borderRadius: 14, overflow: 'hidden', borderWidth: 1, borderColor: borderLine }, getProductPhotoShadow?.(isDark) || {}]}>
            <Image
              key={`${j.imageRevision}:${j.image.uri}`}
              accessibilityLabel="Selected plant photo"
              source={{ uri: j.image.uri }}
              style={s.photo}
            />
          </View>
        ) : (
          <View style={[s.placeholder, { position: 'relative' }]}>
            <View accessible={false} style={{ position: 'absolute', top: 14, left: 14, width: 18, height: 18, borderTopWidth: 2.5, borderLeftWidth: 2.5, borderColor: colors.green, borderTopLeftRadius: 6 }} />
            <View accessible={false} style={{ position: 'absolute', top: 14, right: 14, width: 18, height: 18, borderTopWidth: 2.5, borderRightWidth: 2.5, borderColor: colors.green, borderTopRightRadius: 6 }} />
            <View accessible={false} style={{ position: 'absolute', bottom: 14, left: 14, width: 18, height: 18, borderBottomWidth: 2.5, borderLeftWidth: 2.5, borderColor: colors.green, borderBottomLeftRadius: 6 }} />
            <View accessible={false} style={{ position: 'absolute', bottom: 14, right: 14, width: 18, height: 18, borderBottomWidth: 2.5, borderRightWidth: 2.5, borderColor: colors.green, borderBottomRightRadius: 6 }} />
            <View
              style={{
                width: 64,
                height: 64,
                borderRadius: 32,
                backgroundColor: strongSurface,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: glassBorder,
              }}
            >
              <Icon name="scan" size={32} color={colors.green} active />
            </View>
            <Text style={[s.heading, { textAlign: 'center' }]}>Bring your plant into focus</Text>
            <Text style={[s.muted, { textAlign: 'center', maxWidth: 320 }]}>
              Take a clear leaf photo or choose one from your gallery.
            </Text>
          </View>
        )}

        <View style={{ flexDirection: isPhone ? 'column' : 'row', gap: 10 }}>
          <View style={isPhone ? undefined : { flex: 1 }}>
            <Button
              title={j.image ? strings.retakePhoto : strings.takePhoto}
              icon="camera"
              disabled={j.locked}
              onPress={() => void j.pick(true)}
            />
          </View>
          <View style={isPhone ? undefined : { flex: 1 }}>
            <Button
              title={strings.chooseGallery}
              secondary
              disabled={j.locked}
              onPress={() => void j.pick(false)}
            />
          </View>
        </View>

        {j.image && (
          <Button title="Cancel photo" secondary compact disabled={j.locked} onPress={j.cancelPhoto} />
        )}

        {!j.image && (
          <Text style={[s.muted, { textAlign: 'center' }]}>
            Tip: Use a bright, clear close-up of a single leaf or fruit.
          </Text>
        )}

        {!!j.photoMessage && (
          <Text accessibilityLiveRegion="polite" style={s.notice}>
            {j.photoMessage}
          </Text>
        )}

        {j.image && (
          <View
            style={{
              backgroundColor: paleSurface,
              borderRadius: 18,
              padding: 18,
              gap: 13,
              borderWidth: 1,
              borderColor: glassBorder,
            }}
          >
            <View style={s.between}>
              <Text style={[s.eyebrow, { color: colors.green }]}>Auto-detect &amp; diagnose</Text>
              <Badge>1-Step Fast Scan</Badge>
            </View>
            <Text style={s.muted}>
              {j.health?.multi_crop_analysis || j.health?.fruit_analysis
                ? 'Leave on Auto-detect for leaves or fruit, or tap Leaf / Fruit and a specific crop below.'
                : 'Automatically checks your leaf photo, creates a plant profile and dashboard table, and shows treatment steps.'}
            </Text>

            {j.health?.fruit_analysis && (
              <View style={s.wrap} accessibilityRole="radiogroup" accessibilityLabel="Choose leaf or fruit mode">
                {(['auto', 'leaf', 'fruit'] as const).map(mode => {
                  const active = (j.scanType || 'auto') === mode;
                  const label = mode === 'auto' ? 'Auto (Leaf / Fruit)' : mode === 'leaf' ? 'Leaf Disease' : 'Fruit Check';
                  return (
                    <Button
                      key={mode}
                      title={label}
                      compact
                      selected={active}
                      secondary={!active}
                      disabled={j.locked}
                      onPress={() => {
                        j.setScanType(mode);
                        if (
                          mode === 'fruit' &&
                          j.quickCrop !== 'auto' &&
                          !(j.health?.supported_fruits || []).includes(j.quickCrop)
                        ) {
                          j.setQuickCrop('auto');
                        }
                      }}
                    />
                  );
                })}
              </View>
            )}

            {(j.health?.multi_crop_analysis || j.health?.fruit_analysis) && (
              <View style={{ gap: 8 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: Boolean(cropOverrideOpen || (j.quickCrop && j.quickCrop !== 'auto')) }}
                  onPress={() => setCropOverrideOpen(!cropOverrideOpen)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 48, paddingVertical: 6 }}
                >
                  <View
                    style={{
                      transform: [
                        {
                          rotate: cropOverrideOpen || (j.quickCrop && j.quickCrop !== 'auto') ? '90deg' : '0deg',
                        },
                      ],
                    }}
                  >
                    <Icon name="arrow" size={14} color={colors.green} />
                  </View>
                  <Text style={{ fontSize: 13.5, fontWeight: '700', color: colors.green }}>
                    Specify crop manually (Optional)
                  </Text>
                </Pressable>
                {(cropOverrideOpen || (j.quickCrop && j.quickCrop !== 'auto')) && (
                  <View style={s.wrap} accessibilityRole="radiogroup" accessibilityLabel="Optional crop hint for quick scan">
                    {['auto', ...(j.scanType === 'fruit' ? j.health?.supported_fruits || [] : j.health?.supported_crops || [])].map(
                      crop => {
                        const active = (j.quickCrop || 'auto') === crop;
                        const label = crop === 'auto' ? 'Auto-detect' : crop.charAt(0).toUpperCase() + crop.slice(1);
                        return (
                          <Button
                            key={crop}
                            title={label}
                            compact
                            selected={active}
                            secondary={!active}
                            disabled={j.locked}
                            onPress={() => j.setQuickCrop(crop)}
                          />
                        );
                      },
                    )}
                  </View>
                )}
              </View>
            )}

            <Button
              title={
                j.quickCrop && j.quickCrop !== 'auto'
                  ? `Scan as ${j.quickCrop.charAt(0).toUpperCase() + j.quickCrop.slice(1)} & Diagnose`
                  : strings.quickDiagnoseBtn
              }
              icon="analysis"
              iconVariant="dashboard"
              disabled={
                j.locked ||
                (!j.health?.capabilities.tomato_analysis && !j.health?.multi_crop_analysis && !j.health?.fruit_analysis)
              }
              onPress={() => void j.quickScan()}
            />
          </View>
        )}

        {j.image && (
          <View
            style={{
              backgroundColor: softSurface,
              borderRadius: 16,
              padding: 14,
              gap: 10,
              borderWidth: 1,
              borderColor: borderLine,
            }}
          >
            <Text style={s.eyebrow}>Pre-upload verification</Text>
            <Text style={s.notice}>
              Photo selected: {j.image.fileName || 'Selected image'} ·{' '}
              {j.validation?.is_valid ? 'File validation passed' : 'File validation required'}
            </Text>
            <Button
              title={j.error ? 'Retry photo checks' : 'Use photo — check file and plant suitability'}
              secondary
              compact
              disabled={j.busy}
              onPress={() => void j.validateImage()}
            />
            {j.error && (
              <Text accessibilityRole="alert" style={s.error}>
                {j.error}
              </Text>
            )}
            {j.selected && j.draftRecoverySupported && (
              <Button
                title="Keep draft on this browser"
                secondary
                compact
                disabled={j.locked}
                onPress={() => void j.keepDraft()}
              />
            )}
            {j.validation && !j.validation.is_valid && (
              <Text style={s.error}>Image rejected — file validation failed</Text>
            )}
            {j.validation && (
              <Text style={j.validation.is_valid ? s.notice : s.error}>{j.validation.message}</Text>
            )}
            <View accessibilityLiveRegion="polite" style={{ gap: 6 }}>
              <Text
                style={
                  ['rejected', 'inconclusive', 'unavailable'].includes(j.suitability.status) ? s.error : s.notice
                }
              >
                {j.suitability.status === 'accepted'
                  ? 'Plant-like content detected; tomato identity is not verified.'
                  : j.suitability.status === 'rejected'
                    ? 'Image rejected — non-plant content'
                    : j.suitability.status === 'inconclusive'
                      ? 'Image rejected for analysis — plant content uncertain'
                      : j.suitability.status === 'checking'
                        ? 'Checking plant suitability…'
                        : j.suitability.status === 'unavailable'
                          ? 'Plant suitability unavailable'
                          : 'Plant suitability not checked'}
              </Text>
              {!!j.suitability.message && <Text style={s.muted}>{j.suitability.message}</Text>}
            </View>
          </View>
        )}

        <View style={{ gap: 4 }}>
          {Platform.OS === 'web' && (
            <Text style={s.muted}>
              Live camera requires browser permission and HTTPS or localhost. On a phone using a plain HTTP laptop
              address, use the native app or Choose from Gallery.
            </Text>
          )}
          <Text style={s.muted}>
            JPEG, PNG or WebP · up to 10 MB. Minimum 224 × 224 pixels; maximum 8192 per side and 24 MP.
          </Text>
          {j.draftRecoverySupported && (
            <Text style={s.muted}>
              Saving keeps a local photo and form recovery copy on this browser until the server confirms the save. Use
              one AgriSense tab; avoid shared devices. Browser data clearing removes this copy.
            </Text>
          )}
          <Text style={s.muted}>
            File validation checks format and dimensions only; both leaves and logos can pass it. Plant suitability is
            a separate check. Neither step performs disease analysis or saves a record.
          </Text>
        </View>
      </View>

      {j.plants.length > 0 && j.validation?.is_valid && (
        <View style={s.card}>
          <Text style={s.eyebrow}>02 / Optional manual plant &amp; field context</Text>
          <PlantPicker j={j} />
          <Text style={s.notice}>
            Selected plant: {j.selected?.name || 'None'} · Crop: {j.selected?.crop_name || 'Not recorded'}
          </Text>
          {!canAnalyzeCrop(j.health, j.selected?.crop_name) && (
            <View style={s.section}>
              <Text style={s.notice}>
                {isApple(j.selected) && !j.health?.apple_analysis
                  ? 'Apple disease analysis requires the 38-class checkpoint (model/checkpoints/plant_diseases_38.pt). You can still save Apple photos without analysis, or select a Tomato plant for immediate analysis.'
                  : 'Select a plant with crop set to a supported crop (such as Tomato or Apple when enabled). A plant name alone does not set its crop.'}
              </Text>
              <View style={s.wrap}>
                {j.plants.filter(isTomato).map(plant => (
                  <Button
                    key={plant.id}
                    title={`Select tomato plant: ${plant.name}`}
                    compact
                    disabled={j.locked}
                    onPress={() => j.selectPlant(plant)}
                  />
                ))}
                {j.health?.apple_analysis &&
                  j.plants.filter(isApple).map(plant => (
                    <Button
                      key={plant.id}
                      title={`Select apple plant: ${plant.name}`}
                      compact
                      disabled={j.locked}
                      onPress={() => j.selectPlant(plant)}
                    />
                  ))}
              </View>
              <View style={s.wrap}>
                <Button
                  title="Create a tomato plant"
                  secondary
                  compact
                  disabled={j.locked}
                  onPress={() => {
                    j.chooseCrop('tomato');
                    j.navigate('plants');
                  }}
                />
                {j.health?.apple_analysis && (
                  <Button
                    title="Create an apple plant"
                    secondary
                    compact
                    disabled={j.locked}
                    onPress={() => {
                      j.chooseCrop('apple');
                      j.navigate('plants');
                    }}
                  />
                )}
                {!!j.selected && (
                  <Button
                    title="Edit selected plant crop"
                    secondary
                    compact
                    disabled={j.locked}
                    onPress={() => j.navigate('plants')}
                  />
                )}
              </View>
            </View>
          )}

          <View style={s.divider} />
          <Text style={s.heading}>What did you observe?</Text>
          <Text style={s.muted}>
            Optional, manually entered context only; these values are never model inputs. Enter only measured or
            observed values. Temperature supports -50 to 70°C; humidity supports 0 to 100%.
          </Text>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            <View style={{ flex: 1, minWidth: 180 }}>
              <Field
                label="Temperature (°C, optional)"
                numeric
                disabled={j.locked}
                value={j.temperature}
                setValue={j.setTemperature}
              />
            </View>
            <View style={{ flex: 1, minWidth: 180 }}>
              <Field
                label="Humidity (%, optional)"
                numeric
                disabled={j.locked}
                value={j.humidity}
                setValue={j.setHumidity}
              />
            </View>
          </View>

          <Field
            label="Soil type (optional, up to 100 characters)"
            disabled={j.locked}
            value={j.soilType}
            setValue={j.setSoilType}
          />
          <Text style={s.label}>Soil condition</Text>
          <View style={s.wrap}>
            {(['Dry', 'Normal', 'Wet'] as SoilCondition[]).map(value => (
              <Button
                key={value}
                title={value}
                compact
                secondary={j.condition !== value}
                selected={j.condition === value}
                disabled={j.locked}
                onPress={() => j.setCondition(value)}
              />
            ))}
          </View>

          <View style={{ backgroundColor: softSurface, padding: 12, borderRadius: 12, gap: 4, borderWidth: 1, borderColor: borderLine }}>
            <Text style={s.label}>Observation time (automatic)</Text>
            <Text style={s.body}>
              {new Date(j.observedAt).toLocaleString()} · {j.observedTimezone}
            </Text>
            <Text style={s.muted}>
              Captured when you selected the photo, not its original camera date. Server save time is recorded
              separately.
            </Text>
          </View>

          <Field
            label="Leaf / site reference (optional)"
            disabled={j.locked}
            value={j.trackingRef}
            setValue={j.setTrackingRef}
          />
          <Text style={s.muted}>
            A stable observation ID is generated on save. Add a reference only to track the same leaf or site. This
            alone does not establish comparable measurements.
          </Text>
          <Field
            label="Notes (optional, up to 2,000 characters)"
            maxLength={2000}
            multiline
            disabled={j.locked}
            value={j.notes}
            setValue={j.setNotes}
          />

          <Text style={s.notice}>
            Disease analysis has not completed for this draft. Analyze and save checks plant suitability again before
            classification. Screening can make mistakes; scores and tomato severity are uncalibrated experimental AI
            measurements.
          </Text>
          {!canAnalyzeCrop(j.health, j.selected?.crop_name) && (
            <Text style={s.muted}>
              {j.health?.multi_crop_analysis
                ? 'Select a plant with a supported crop to enable analysis. Other plants can still be recorded without analysis.'
                : 'Select a plant with crop set to tomato to enable analysis. Other plants can still be recorded without analysis.'}
            </Text>
          )}
          {j.analysisBlockers.length > 0 && (
            <Text style={s.notice}>Analyze disabled: {j.analysisBlockers.join(' ')}</Text>
          )}
          <Button
            title={
              j.pendingId && j.pendingAnalysis
                ? 'Retry analysis and save'
                : isApple(j.selected)
                  ? 'Analyze apple leaf and save'
                  : isTomato(j.selected)
                    ? 'Analyze tomato leaf and save'
                    : 'Analyze leaf and save'
            }
            icon="analysis"
            iconVariant="dashboard"
            disabled={j.analysisBlockers.length > 0}
            onPress={() => void j.saveRecord(true)}
          />
          {j.recordBlockers.length > 0 && (
            <Text style={s.muted}>Save disabled: {j.recordBlockers.join(' ')}</Text>
          )}
          <Button
            title={j.pendingId && j.pendingAnalysis === false ? 'Retry the same save' : 'Save observation without analysis'}
            secondary
            disabled={j.recordBlockers.length > 0}
            onPress={() => void j.saveRecord()}
          />
        </View>
      )}

      {j.pendingId && (
        <View style={s.card}>
          <Text style={s.notice}>
            The save may already have completed. Retry uses the same request ID.{' '}
            {j.draftRecoverySupported
              ? 'A recovery copy is kept on this browser. Restore it after reopening to check for a completed save.'
              : 'Keep this form open while checking history; native drafts are not retained after an app restart.'}
          </Text>
          <View style={{ flexDirection: isPhone ? 'column' : 'row', gap: 10 }}>
            <View style={isPhone ? undefined : { flex: 1 }}>
              <Button
                title="Check saved history"
                secondary
                disabled={j.busy}
                onPress={() => void j.openHistory('history')}
              />
            </View>
            <View style={isPhone ? undefined : { flex: 1 }}>
              <Button
                title="Discard this form after checking history"
                secondary
                disabled={j.busy}
                onPress={j.clearDraft}
              />
            </View>
          </View>
          <Text style={s.muted}>Discarding the form does not delete any saved record.</Text>
        </View>
      )}

      <View style={{ paddingHorizontal: 4, gap: 4 }}>
        <View style={s.between}>
          <Text style={[s.muted, { fontSize: 12 }]}>Backend: {API_URL}</Text>
          <Pressable
            accessibilityRole="button"
            disabled={j.busy}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            onPress={() => void j.refresh()}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 44 }}
          >
            <Icon name="refresh" size={14} color={colors.green} />
            <Text style={{ fontSize: 13, fontWeight: '700', color: colors.green }}>Refresh status</Text>
          </Pressable>
        </View>
      </View>
    </>
  );
}
