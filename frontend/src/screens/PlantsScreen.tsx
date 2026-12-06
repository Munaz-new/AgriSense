import React, { useState } from 'react';
import { ActivityIndicator, Image, Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { API_URL } from '../api';
import { colors as fallbackColors, getProductPhotoShadow, s as fallbackStyles, useTheme } from '../theme';
import { Button, Badge, Field, Title, date } from '../components/UI';
import { Icon } from '../components/Icon';

export function PlantsScreen({ j }: { j: Journal }) {
  const { width } = typeof useWindowDimensions === 'function' ? useWindowDimensions() : { width: 390 };
  const isWideGrid = width >= 760;
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  const isDark = theme?.isDark || false;

  const [adding, setAdding] = useState(
    !j.plants.length || j.cropChoice === 'tomato' || j.cropChoice === 'apple' || !!j.pendingPlant,
  );
  const [editing, setEditing] = useState<string | null>(null);
  const [editChoice, setEditChoice] = useState<'tomato' | 'apple' | 'other' | 'unknown'>('unknown');
  const [editOther, setEditOther] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string; observations: number | null } | null>(null);
  const [deleteMessage, setDeleteMessage] = useState('');

  const softSurface = colors.surfaceSoft || '#FAFDFB';
  const glassBorder = colors.glassBorder || '#CBE0D2';

  return (
    <>
      <Modal
        visible={!!deleteTarget}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!j.busy) setDeleteTarget(null);
        }}
      >
        <View style={{ flex: 1, justifyContent: 'center', padding: 24, backgroundColor: isDark ? 'rgba(0,0,0,0.68)' : 'rgba(12,25,18,0.52)' }}>
          <View
            accessibilityViewIsModal
            style={[s.card, { width: '100%', maxWidth: 440, alignSelf: 'center', gap: 14, padding: 24 }]}
          >
            <Text accessibilityRole="header" style={s.heading}>
              Delete Plant?
            </Text>
            <Text style={s.muted}>{`Are you sure you want to delete ${deleteTarget?.name || ''}? This action cannot be undone.`}</Text>
            {deleteTarget?.observations !== null &&
              deleteTarget?.observations !== undefined &&
              deleteTarget.observations > 0 && (
                <Text style={s.notice}>{`This plant has ${deleteTarget.observations} saved observation${deleteTarget.observations === 1 ? '' : 's'}. The app preserves its history and photos and will not delete this plant while those records exist. Use the private backup and offline deletion workflow to remove a plant with history.`}</Text>
              )}
            {deleteTarget?.observations === null && (
              <Text style={s.notice}>The server protects saved history and will reject deletion if observations exist.</Text>
            )}
            {!!deleteMessage && (
              <Text accessibilityRole="alert" style={s.error}>
                {deleteMessage}
              </Text>
            )}
            {!!j.error && (
              <Text accessibilityRole="alert" style={s.error}>
                {j.error}
              </Text>
            )}
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <Button
                title="Cancel"
                secondary
                disabled={j.busy}
                onPress={() => {
                  setDeleteMessage('');
                  setDeleteTarget(null);
                }}
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete Plant"
                accessibilityState={{ disabled: j.busy }}
                disabled={j.busy}
                onPress={async () => {
                  if (!deleteTarget || j.busy) return;
                  const target = deleteTarget;
                  setDeleteMessage('');
                  const removed = await j.deletePlant(target.id);
                  if (removed) {
                    setDeleteMessage(`${target.name} was deleted.`);
                    setDeleteTarget(null);
                  }
                }}
                style={({ pressed }) => [
                  s.button,
                  {
                    backgroundColor: colors.error,
                    minHeight: 44,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 8,
                    opacity: j.busy || pressed ? 0.78 : 1,
                  },
                ]}
              >
                {j.busy ? <ActivityIndicator color="#FFF" /> : <Icon name="trash" color="#FFF" size={16} />}
                <Text style={s.buttonText}>{j.busy ? 'Deleting…' : 'Delete Plant'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Title title="My Plants" subtitle="One profile for each physical plant." />
      {!!deleteMessage && (
        <Text accessibilityLiveRegion="polite" style={s.notice}>
          {deleteMessage}
        </Text>
      )}

      <View style={isWideGrid ? { alignSelf: 'flex-start', minWidth: 220 } : undefined}>
        <Button
          title={adding ? 'Close plant form' : 'Add Plant'}
          icon={adding ? undefined : 'plus'}
          secondary={adding}
          disabled={j.locked}
          onPress={() => setAdding(!adding)}
        />
      </View>

      {adding && (
        <View style={[s.card, { borderColor: glassBorder, backgroundColor: softSurface }]}>
          <Text style={s.eyebrow}>New plant profile</Text>
          <Text style={s.heading}>Meet your next plant</Text>
          <Field label="Plant name / identifier" value={j.name} setValue={j.setName} disabled={j.locked} />
          <Text style={s.label}>Crop (choose what this plant is)</Text>
          <View style={s.wrap} accessibilityRole="radiogroup" accessibilityLabel="Choose the plant crop">
            <Button
              title="Tomato"
              compact
              selected={j.cropChoice === 'tomato'}
              secondary={j.cropChoice !== 'tomato'}
              disabled={j.locked}
              onPress={() => j.chooseCrop('tomato')}
            />
            <Button
              title="Apple"
              compact
              selected={j.cropChoice === 'apple'}
              secondary={j.cropChoice !== 'apple'}
              disabled={j.locked}
              onPress={() => j.chooseCrop('apple')}
            />
            <Button
              title="Other crop"
              compact
              selected={j.cropChoice === 'other'}
              secondary={j.cropChoice !== 'other'}
              disabled={j.locked}
              onPress={() => j.chooseCrop('other')}
            />
            <Button
              title="Not recorded"
              compact
              selected={j.cropChoice === 'unknown'}
              secondary={j.cropChoice !== 'unknown'}
              disabled={j.locked}
              onPress={() => j.chooseCrop('unknown')}
            />
          </View>
          {j.cropChoice === 'other' && (
            <Field label="Other crop name" value={j.cropName} setValue={j.setCropName} disabled={j.locked} />
          )}
          <Text style={s.muted}>
            The plant name is an identifier. Disease analysis runs for supported crops (Tomato, and Apple / multi-crop
            when plant_diseases_38.pt is installed). Other crops can still be saved as observations without analysis.
          </Text>
          <Button
            title={j.pendingPlant ? 'Retry the same plant save' : 'Save plant'}
            disabled={j.busy || j.pendingId !== null || !j.name.trim()}
            onPress={() => void j.addPlant()}
          />
          {j.pendingPlant && (
            <>
              <Text style={s.notice}>
                The plant may already be saved. Refresh plants below, then retry with the same request ID. Keep this app
                open; after restarting, check the plant list before creating it again.
              </Text>
              <Button
                title="Unlock plant form after checking plants"
                secondary
                disabled={j.busy}
                onPress={j.discardPendingPlant}
              />
            </>
          )}
        </View>
      )}

      {(() => {
        const renderCard = (plant: (typeof j.plants)[number]) => {
          const items = j.records[plant.id];
          const latest = items?.[items.length - 1];
          const isSelected = j.selected?.id === plant.id;
          return (
            <View key={plant.id} style={[s.card, isSelected && s.selected, { flex: 1, justifyContent: 'space-between' }]}>
              <View style={{ gap: 12 }}>
                <View style={s.row}>
                  {latest ? (
                    <View style={[{ borderRadius: 12, overflow: 'hidden' }, getProductPhotoShadow?.(isDark) || {}]}>
                      <Image
                        accessibilityLabel={`Latest photo of ${plant.name}`}
                        source={{ uri: `${API_URL}${latest.image_path}` }}
                        style={s.thumbnail}
                      />
                    </View>
                  ) : (
                    <View style={[s.thumbnail, { justifyContent: 'center', alignItems: 'center' }]}>
                      <Icon name="plants" size={30} color={colors.green} active />
                    </View>
                  )}
                  <View style={[s.flex, { gap: 4 }]}>
                    <View style={s.between}>
                      <Text style={s.heading} numberOfLines={2}>{plant.name}</Text>
                      {isSelected && <Badge>Selected</Badge>}
                    </View>
                    <Text style={s.muted}>Crop: {plant.crop_name || 'Not recorded'}</Text>
                    <Text style={s.muted}>
                      {items ? `${items.length} observations` : 'Records unavailable'}
                      {latest ? ` · Latest ${date(latest.observed_at || latest.created_at)}` : ` · Added ${date(plant.created_at)}`}
                    </Text>
                  </View>
                </View>

                <View style={s.divider} />

                <View style={s.wrap}>
                  <Button
                    title={isSelected ? 'Selected plant' : `Select ${plant.name}`}
                    secondary
                    compact
                    disabled={j.locked || isSelected}
                    onPress={() => j.selectPlant(plant)}
                  />
                  {editing !== plant.id && (
                    <Button
                      title={`Edit crop for ${plant.name}`}
                      secondary
                      compact
                      disabled={j.locked}
                      onPress={() => {
                        setEditing(plant.id);
                        const normalizedCrop = plant.crop_name?.trim().toLowerCase();
                        setEditChoice(
                          normalizedCrop === 'tomato'
                            ? 'tomato'
                            : normalizedCrop === 'apple'
                              ? 'apple'
                              : plant.crop_name
                                ? 'other'
                                : 'unknown',
                        );
                        setEditOther(
                          normalizedCrop === 'tomato' || normalizedCrop === 'apple' ? '' : plant.crop_name || '',
                        );
                      }}
                    />
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Delete ${plant.name}`}
                    disabled={j.locked}
                    onPress={() => {
                      setDeleteMessage('');
                      setDeleteTarget({ id: plant.id, name: plant.name, observations: items?.length ?? null });
                    }}
                    style={({ pressed }) => [
                      {
                        minHeight: 42,
                        paddingHorizontal: 15,
                        borderRadius: 9999,
                        borderWidth: 1,
                        borderColor: colors.errorBorder || 'rgba(166,58,50,0.2)',
                        backgroundColor: colors.errorPaper || '#FDF4F3',
                        flexDirection: 'row',
                        alignItems: 'center',
                        gap: 6,
                        opacity: j.locked || pressed ? 0.7 : 1,
                      },
                    ]}
                  >
                    <Icon name="trash" color={colors.error} size={15} />
                    <Text style={[s.secondaryText, { color: colors.error, fontSize: 13, fontWeight: '600' }]}>Delete</Text>
                  </Pressable>
                </View>

                {editing === plant.id && (
                  <View style={[s.card, { backgroundColor: softSurface }]}>
                    <Text style={s.notice}>
                      Changing this label updates the existing plant and its history. Choose Tomato or Apple only if you have
                      confirmed this plant matches that crop.
                    </Text>
                    <View style={s.wrap} accessibilityRole="radiogroup" accessibilityLabel={`Choose crop for ${plant.name}`}>
                      <Button
                        title="Tomato"
                        compact
                        selected={editChoice === 'tomato'}
                        secondary={editChoice !== 'tomato'}
                        disabled={j.locked}
                        onPress={() => setEditChoice('tomato')}
                      />
                      <Button
                        title="Apple"
                        compact
                        selected={editChoice === 'apple'}
                        secondary={editChoice !== 'apple'}
                        disabled={j.locked}
                        onPress={() => setEditChoice('apple')}
                      />
                      <Button
                        title="Other crop"
                        compact
                        selected={editChoice === 'other'}
                        secondary={editChoice !== 'other'}
                        disabled={j.locked}
                        onPress={() => setEditChoice('other')}
                      />
                      <Button
                        title="Not recorded"
                        compact
                        selected={editChoice === 'unknown'}
                        secondary={editChoice !== 'unknown'}
                        disabled={j.locked}
                        onPress={() => setEditChoice('unknown')}
                      />
                    </View>
                    {editChoice === 'other' && (
                      <Field
                        label={`Other crop name for ${plant.name}`}
                        value={editOther}
                        setValue={setEditOther}
                        disabled={j.locked}
                      />
                    )}
                    <Button
                      title={
                        editChoice === 'tomato'
                          ? `Save crop as Tomato for ${plant.name}`
                          : editChoice === 'apple'
                            ? `Save crop as Apple for ${plant.name}`
                            : editChoice === 'other'
                              ? `Save crop as ${editOther.trim() || 'Other'} for ${plant.name}`
                              : `Mark crop unrecorded for ${plant.name}`
                      }
                      disabled={j.locked || (editChoice === 'other' && !editOther.trim())}
                      onPress={() =>
                        void j
                          .updatePlantCrop(
                            plant.id,
                            editChoice === 'tomato'
                              ? 'tomato'
                              : editChoice === 'apple'
                                ? 'apple'
                                : editChoice === 'other'
                                  ? editOther.trim()
                                  : null,
                          )
                          .then(saved => {
                            if (saved) setEditing(null);
                          })
                      }
                    />
                    <Button title="Cancel crop edit" secondary compact disabled={j.locked} onPress={() => setEditing(null)} />
                  </View>
                )}
              </View>

              <View style={s.wrap}>
                <Button
                  title="New Observation"
                  icon="scan"
                  compact
                  disabled={j.locked || !j.health?.capabilities.record_only}
                  onPress={() => j.startScan(plant)}
                />
                <Button
                  title="Plant History"
                  secondary
                  compact
                  disabled={j.busy || (j.pendingId !== null && j.selected?.id !== plant.id)}
                  onPress={() => void j.openHistory('history', plant)}
                />
                <Button
                  title="Health Dashboard"
                  secondary
                  compact
                  disabled={j.busy || (j.pendingId !== null && j.selected?.id !== plant.id)}
                  onPress={() => void j.openHistory('dashboard', plant)}
                />
              </View>
            </View>
          );
        };

        if (!isWideGrid) {
          return j.plants.map(renderCard);
        }

        const rows: typeof j.plants[] = [];
        for (let i = 0; i < j.plants.length; i += 2) {
          rows.push(j.plants.slice(i, i + 2));
        }
        return (
          <View style={{ gap: 14 }}>
            {rows.map((pair, idx) => (
              <View key={`plant-row-${idx}`} style={{ flexDirection: 'row', gap: 14, alignItems: 'stretch' }}>
                {pair.map(p => (
                  <View key={p.id} style={{ flex: 1, minWidth: 0 }}>
                    {renderCard(p)}
                  </View>
                ))}
                {pair.length === 1 && <View style={{ flex: 1, minWidth: 0 }} />}
              </View>
            ))}
          </View>
        );
      })()}

      <Button title="Refresh plants" secondary compact disabled={j.busy} onPress={() => void j.refresh()} />
    </>
  );
}
