import React from 'react';
import { Text, View, useWindowDimensions } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { colors, s } from '../theme';
import { Button, Badge, Empty } from '../components/UI';
import { Icon } from '../components/Icon';
import { ObservationCard } from '../components/ObservationCard';
import { homeHealthSummary, followUpCareReminder } from '../recordState';
import { getAppStrings } from '../treatmentGuidance';

export function HomeScreen({ j }: { j: Journal }) {
  const { width } = useWindowDimensions();
  const isPhone = width < 460;
  const strings = getAppStrings(j.language || 'en');
  const all = Object.values(j.records)
    .flat()
    .sort((a, b) => (b.observed_at || b.created_at).localeCompare(a.observed_at || a.created_at));
  const count = j.selected ? j.records[j.selected.id]?.length : undefined;
  const reminder = followUpCareReminder(j.selected ? j.records[j.selected.id] : undefined);

  return (
    <>
      <View style={{ gap: 6 }}>
        <Text style={s.eyebrow}>{strings.heroEyebrow}</Text>
        <Text style={s.title}>{strings.heroHeadline}</Text>
        <Text style={s.muted}>{strings.heroSub}</Text>
      </View>

      <View style={s.hero}>
        {/* Subtle decorative botanical glow circles */}
        <View
          accessible={false}
          style={{
            position: 'absolute',
            right: -46,
            top: -54,
            width: 190,
            height: 190,
            borderRadius: 95,
            backgroundColor: 'rgba(212, 230, 201, 0.08)',
          }}
        />
        <View
          accessible={false}
          style={{
            position: 'absolute',
            right: 40,
            bottom: -75,
            width: 150,
            height: 150,
            borderRadius: 75,
            backgroundColor: 'rgba(212, 230, 201, 0.05)',
          }}
        />
        <View style={s.between}>
          <Text style={[s.eyebrow, { color: '#C6DEC9' }]}>Observe · Record · Revisit</Text>
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              backgroundColor: 'rgba(255,255,255,0.1)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name="plants" variant="dashboard" color="#E1F0E4" size={26} />
          </View>
        </View>
        <Text style={s.heroTitle}>Every photo tells{'\n'}part of the story.</Text>
        <Text style={s.heroBody}>
          Keep a photo journal of the same plant, detect leaf and fruit issues in one tap, and watch visual care clips.
        </Text>
        <View style={[s.wrap, { gap: 8 }]}>
          {['1-Tap Auto Detect', '38+ Leaf & Fruit Issues', 'Treatment Video Clips'].map(chip => (
            <View
              key={chip}
              style={{
                backgroundColor: 'rgba(255,255,255,0.12)',
                paddingHorizontal: 11,
                paddingVertical: 5,
                borderRadius: 9999,
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.16)',
              }}
            >
              <Text style={{ color: '#EAF4EC', fontSize: 11.5, fontWeight: '600' }}>{chip}</Text>
            </View>
          ))}
        </View>
        <View style={{ paddingTop: 4 }}>
          <Button
            title={strings.scanPlantBtn}
            icon="scan"
            iconVariant="dashboard"
            secondary
            disabled={j.busy || !j.health?.capabilities.record_only}
            onPress={() => j.startScan()}
          />
        </View>
      </View>

      <View style={s.row}>
        <View style={[s.card, s.flex]}>
          <View style={s.between}>
            <Text style={s.metric}>{j.plants.length}</Text>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: colors.pale || '#E3EFE7',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="plants" variant="dashboard" size={18} />
            </View>
          </View>
          <Text style={[s.muted, { fontWeight: '600' }]}>My plants</Text>
        </View>
        <View style={[s.card, s.flex]}>
          <View style={s.between}>
            <Text style={s.metric}>{all.length}</Text>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 12,
                backgroundColor: colors.pale || '#E3EFE7',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="history" variant="dashboard" size={18} />
            </View>
          </View>
          <Text style={[s.muted, { fontWeight: '600' }]}>Observations</Text>
        </View>
      </View>

      <View style={s.section}>
        <Text style={s.heading}>In your garden</Text>
        {j.selected ? (
          <View style={[s.card, { borderColor: '#CBE0D2', backgroundColor: '#FAFDFB' }]}>
            <View style={s.between}>
              <Badge>Selected plant</Badge>
              <Text style={[s.muted, { fontWeight: '600' }]}>
                {count === undefined ? 'Loading records…' : `${count} observations`}
              </Text>
            </View>
            <View style={{ gap: 2 }}>
              <Text style={s.heading}>{j.selected.name}</Text>
              <Text style={s.muted}>{j.selected.crop_name || 'Crop not recorded'}</Text>
            </View>
            <View style={{ flexDirection: isPhone ? 'column' : 'row', gap: 10 }}>
              <View style={isPhone ? undefined : { flex: 1 }}>
                <Button
                  title="Plant history"
                  secondary
                  icon="history"
                  iconVariant="dashboard"
                  disabled={j.busy}
                  onPress={() => void j.openHistory('history')}
                />
              </View>
              <View style={isPhone ? undefined : { flex: 1 }}>
                <Button
                  title="Manage my plants"
                  secondary
                  disabled={j.locked}
                  onPress={() => j.navigate('plants')}
                />
              </View>
            </View>
          </View>
        ) : (
          <>
            <Empty title="Start with one plant">Give your plant a name and keep its observations in one place.</Empty>
            <Button
              title="Add your first plant"
              icon="plus"
              iconVariant="dashboard"
              disabled={j.locked}
              onPress={() => j.navigate('plants')}
            />
          </>
        )}
      </View>

      <View style={s.card}>
        <View style={s.between}>
          <View style={s.row}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 10,
                backgroundColor: colors.pale || '#E3EFE7',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Icon name="history" variant="dashboard" size={18} />
            </View>
            <Text style={s.heading}>Health over time</Text>
          </View>
        </View>
        <Text style={s.body}>{homeHealthSummary(j.selected ? j.records[j.selected.id] : undefined)}</Text>
        {reminder && (
          <View
            style={{
              backgroundColor: reminder.due ? '#FEF4E6' : '#F2F8F3',
              borderRadius: 14,
              padding: 12,
              gap: 8,
              borderWidth: 1,
              borderColor: reminder.due ? '#F5D5A6' : '#CBE0D2',
            }}
          >
            <Text style={[s.eyebrow, { color: reminder.due ? '#9A5B13' : colors.green }]}>
              {reminder.due ? 'Follow-up check due' : 'Follow-up care check'}
            </Text>
            <Text style={s.muted}>{reminder.message}</Text>
            <Button
              title="Rescan leaf now"
              compact
              secondary={!reminder.due}
              disabled={j.busy || !j.health?.capabilities.record_only}
              onPress={() => j.startScan(j.selected || undefined)}
            />
          </View>
        )}
        <Text style={s.muted}>
          Repeated observations build a history. Health comparison needs validated severity measurements.
        </Text>
        {j.selected && (
          <Button
            title="Open health dashboard"
            secondary
            disabled={j.busy}
            onPress={() => void j.openHistory('dashboard')}
          />
        )}
      </View>

      <View style={s.section}>
        <Text style={s.heading}>Recent observations</Text>
        {all.slice(0, 2).map(o => (
          <ObservationCard
            key={o.id}
            observation={o}
            plant={j.plants.find(p => p.id === o.plant_id)}
            compact
          />
        ))}
        {!all.length && (
          <View style={s.softCard || s.card}>
            <Text style={s.muted}>Your saved photos will appear here.</Text>
          </View>
        )}
      </View>

      <View style={[s.card, { backgroundColor: '#F5F7F4' }]}>
        <Text style={s.eyebrow}>Service status</Text>
        <Text style={s.notice}>{j.health?.analysis_message || 'Connect to the backend to check analysis availability.'}</Text>
        <Button title="Refresh garden" secondary compact disabled={j.busy} onPress={() => void j.refresh()} />
      </View>
    </>
  );
}
