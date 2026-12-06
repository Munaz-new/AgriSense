import React, { useState } from 'react';
import { ActivityIndicator, Modal, Platform, Pressable, Share, Text, View, useWindowDimensions } from 'react-native';
import type { Observation } from '../api';
import { Journal } from '../hooks/useJournal';
import { exportFilename, formatPlantHistoryCsv, formatPlantHistoryJson, formatPlantReportHtml } from '../recordState';
import { colors as fallbackColors, s as fallbackStyles, useTheme } from '../theme';
import { Button, Title, Empty, date } from '../components/UI';
import { Icon } from '../components/Icon';
import { PlantPicker } from '../components/PlantPicker';
import { ObservationCard } from '../components/ObservationCard';

export function HistoryScreen({ j }: { j: Journal }) {
  const { width } = useWindowDimensions();
  const isPhone = width < 460;
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  const isDark = theme?.isDark || false;

  const items = j.selected ? j.records[j.selected.id] : undefined;
  const [deleteTarget, setDeleteTarget] = useState<Observation | null>(null);
  const [actionMessage, setActionMessage] = useState('');

  async function exportHistory(format: 'csv' | 'json' | 'html') {
    if (!j.selected || !items?.length) return;
    const filename = exportFilename(j.selected.name, format);
    const content =
      format === 'csv'
        ? formatPlantHistoryCsv(j.selected, items)
        : format === 'html'
          ? formatPlantReportHtml(j.selected, items)
          : formatPlantHistoryJson(j.selected, items);
    const mimeType =
      format === 'csv'
        ? 'text/csv;charset=utf-8'
        : format === 'html'
          ? 'text/html;charset=utf-8'
          : 'application/json;charset=utf-8';
    try {
      if (Platform.OS === 'web' && typeof document !== 'undefined' && typeof Blob !== 'undefined') {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        try {
          if (format === 'html' && typeof window !== 'undefined') {
            const opened = window.open(url, '_blank', 'noopener,noreferrer');
            if (opened) {
              setActionMessage(`Opened printable health report for ${j.selected.name}. Use Ctrl+P / Save as PDF.`);
              return;
            }
          }
          const link = document.createElement('a');
          link.href = url;
          link.download = filename;
          document.body.appendChild(link);
          link.click();
          link.remove();
        } finally {
          setTimeout(() => URL.revokeObjectURL(url), 4000);
        }
        setActionMessage(`Exported ${items.length} observation${items.length === 1 ? '' : 's'} as ${filename}.`);
        return;
      }
      await Share.share({ title: filename, message: format === 'html' ? formatPlantHistoryCsv(j.selected, items) : content });
      setActionMessage(`Prepared ${format.toUpperCase()} export (${filename}).`);
    } catch {
      setActionMessage(`Could not export ${format.toUpperCase()} history on this device.`);
    }
  }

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
              Delete Observation?
            </Text>
            <Text style={s.muted}>
              {`Are you sure you want to delete this observation${deleteTarget?.observed_at || deleteTarget?.created_at ? ` from ${date(deleteTarget.observed_at || deleteTarget.created_at)}` : ''}? Its photo and analysis record will be removed.`}
            </Text>
            {!!j.error && (
              <Text accessibilityRole="alert" style={s.error}>
                {j.error}
              </Text>
            )}
            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <Button title="Cancel" secondary disabled={j.busy} onPress={() => setDeleteTarget(null)} />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete Observation"
                accessibilityState={{ disabled: j.busy }}
                disabled={j.busy}
                onPress={async () => {
                  if (!deleteTarget || !j.selected || j.busy) return;
                  const target = deleteTarget;
                  const plantId = j.selected.id;
                  setActionMessage('');
                  const removed = await j.deleteObservation(plantId, target.id);
                  if (removed) {
                    setDeleteTarget(null);
                    setActionMessage('Observation deleted.');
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
                <Text style={s.buttonText}>{j.busy ? 'Deleting…' : 'Delete Observation'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      <Title title="Observation history" subtitle="Small moments, saved over time." />

      {j.plants.length ? (
        <>
          <View style={s.card}>
            <PlantPicker j={j} />
            <Text style={s.muted}>
              Newest first by observation time. Save time is used when observation time is unknown.
            </Text>
            <View style={{ flexDirection: isPhone ? 'column' : 'row', gap: 10 }}>
              <View style={isPhone ? undefined : { flex: 1 }}>
                <Button
                  title="Health dashboard"
                  secondary
                  compact
                  disabled={j.busy}
                  onPress={() => void j.openHistory('dashboard')}
                />
              </View>
              <View style={isPhone ? undefined : { flex: 1 }}>
                <Button
                  title="Refresh history"
                  secondary
                  compact
                  disabled={j.busy}
                  onPress={() => void j.openHistory('history')}
                />
              </View>
            </View>
          </View>

          {!!actionMessage && (
            <Text accessibilityLiveRegion="polite" style={s.notice}>
              {actionMessage}
            </Text>
          )}

          {!!items?.length && (
            <View style={[s.card, { backgroundColor: colors.surfaceSoft || '#F5F7F4' }]}>
              <View style={s.between}>
                <View style={s.flex}>
                  <Text style={s.eyebrow}>Export history</Text>
                  <Text style={s.muted}>{`Download ${items.length} observation${items.length === 1 ? '' : 's'} for ${j.selected?.name || 'this plant'}.`}</Text>
                </View>
              </View>
              <View style={s.wrap}>
                <Button title="Export CSV" secondary compact disabled={j.busy} onPress={() => void exportHistory('csv')} />
                <Button title="Export JSON" secondary compact disabled={j.busy} onPress={() => void exportHistory('json')} />
                <Button title="Printable Health Report" secondary compact disabled={j.busy} onPress={() => void exportHistory('html')} />
              </View>
            </View>
          )}

          {items === undefined ? (
            <Text style={s.muted}>History has not loaded. Refresh to try again.</Text>
          ) : items.length ? (
            [...items]
              .reverse()
              .map(o => (
                <ObservationCard
                  key={o.id}
                  observation={o}
                  plant={j.selected}
                  language={j.language}
                  onChangeLanguage={j.changeLanguage}
                  deleteDisabled={j.locked}
                  onDelete={() => {
                    setActionMessage('');
                    setDeleteTarget(o);
                  }}
                />
              ))
          ) : (
            <Empty title="Your story starts here">Save a photo observation to begin this plant’s history.</Empty>
          )}

          <Button
            title="New observation"
            icon="scan"
            disabled={j.locked || !j.health?.capabilities.record_only}
            onPress={() => j.startScan()}
          />
        </>
      ) : (
        <>
          <Empty title="No plants yet">Add your first plant to start a photo history.</Empty>
          <Button title="Add Plant" onPress={() => j.navigate('plants')} />
        </>
      )}
    </>
  );
}
