import React from 'react';
import { ScrollView, Pressable, Text, View } from 'react-native';
import { Journal } from '../hooks/useJournal';
import { colors as fallbackColors, s as fallbackStyles, useTheme } from '../theme';

export function PlantPicker({ j }: { j: Journal }) {
  const theme = useTheme?.();
  const colors = theme?.palette || fallbackColors;
  const s = theme?.s || fallbackStyles;
  return (
    <View style={s.section}>
      <Text style={s.label}>Selected plant</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator contentContainerStyle={s.row}>
        {j.plants.map(plant => {
          const isSelected = j.selected?.id === plant.id;
          return (
            <Pressable
              key={plant.id}
              accessibilityRole="button"
              accessibilityLabel={`Select plant ${plant.name}, crop ${plant.crop_name || 'not recorded'}`}
              accessibilityState={{ selected: isSelected, disabled: j.locked }}
              disabled={j.locked}
              onPress={() => j.selectPlant(plant)}
              style={({ pressed }) => [
                {
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 14,
                  borderWidth: isSelected ? 1.5 : 1,
                  borderColor: isSelected ? colors.green : colors.line || 'rgba(15, 28, 21, 0.09)',
                  backgroundColor: isSelected ? colors.pale || '#E3F1E7' : colors.pillBg || 'rgba(255,255,255,0.68)',
                  maxWidth: 230,
                  gap: 2,
                  opacity: j.locked ? 0.45 : pressed ? 0.85 : 1,
                },
              ]}
            >
              <Text
                style={[s.buttonText, s.secondaryText, { textAlign: 'left', color: isSelected ? colors.green : colors.ink }]}
                numberOfLines={1}
              >
                {plant.name}
              </Text>
              <Text style={[s.muted, { fontSize: 12 }]} numberOfLines={1}>
                Crop: {plant.crop_name || 'Not recorded'}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
