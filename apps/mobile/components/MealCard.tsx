import React from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Image } from 'react-native'
import { router } from 'expo-router'
import { Colors } from '@/constants/Colors'
import type { MealLog } from '@/lib/api'

interface MealCardProps {
  meal: MealLog
  onDelete?: (id: string) => void
}

const MEAL_TYPE_ICONS: Record<string, string> = {
  breakfast: '🌅',
  lunch: '☀️',
  dinner: '🌙',
  snack: '🍎',
}

export function MealCard({ meal, onDelete }: MealCardProps) {
  const timeString = new Date(meal.logged_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  const icon = meal.meal_type ? MEAL_TYPE_ICONS[meal.meal_type] : '🍽️'
  const topFoods = meal.meal_foods?.slice(0, 3) ?? []

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => router.push(`/meal/${meal.id}`)}
      activeOpacity={0.85}
    >
      <View style={styles.row}>
        {/* Photo or placeholder */}
        <View style={styles.photoContainer}>
          {meal.photo_url ? (
            <Image source={{ uri: meal.photo_url }} style={styles.photo} />
          ) : (
            <View style={styles.photoPlaceholder}>
              <Text style={styles.placeholderIcon}>{icon}</Text>
            </View>
          )}
        </View>

        {/* Content */}
        <View style={styles.content}>
          <View style={styles.headerRow}>
            <Text style={styles.mealName} numberOfLines={1}>
              {meal.meal_name ?? (meal.meal_type ? `${icon} ${capitalize(meal.meal_type)}` : '🍽️ Meal')}
            </Text>
            <Text style={styles.time}>{timeString}</Text>
          </View>

          {/* Food list */}
          {topFoods.length > 0 && (
            <Text style={styles.foodList} numberOfLines={1}>
              {topFoods.map((f) => f.name).join(' · ')}
              {meal.meal_foods.length > 3 ? ` +${meal.meal_foods.length - 3}` : ''}
            </Text>
          )}

          {/* Macro chips */}
          <View style={styles.chips}>
            <MacroChip value={meal.total_calories} label="kcal" color={Colors.accent} />
            <MacroChip value={meal.total_protein_g} label="P" color={Colors.protein} />
            <MacroChip value={meal.total_carbs_g} label="C" color={Colors.carbs} />
            <MacroChip value={meal.total_fat_g} label="F" color={Colors.fat} />
          </View>
        </View>
      </View>

      {/* Confidence indicator */}
      {meal.ai_confidence !== null && meal.ai_confidence < 0.7 && (
        <View style={styles.lowConfidence}>
          <Text style={styles.lowConfidenceText}>⚠️ Low confidence — tap to review</Text>
        </View>
      )}
    </TouchableOpacity>
  )
}

function MacroChip({ value, label, color }: { value: number; label: string; color: string }) {
  return (
    <View style={[styles.chip, { borderColor: color + '40' }]}>
      <Text style={[styles.chipValue, { color }]}>{Math.round(value)}</Text>
      <Text style={styles.chipLabel}>{label}</Text>
    </View>
  )
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  photoContainer: {
    width: 72,
    height: 72,
    borderRadius: 12,
    overflow: 'hidden',
    flexShrink: 0,
  },
  photo: {
    width: '100%',
    height: '100%',
  },
  photoPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.bgInput,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderIcon: {
    fontSize: 28,
  },
  content: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  mealName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    flex: 1,
  },
  time: {
    fontSize: 12,
    color: Colors.textMuted,
    marginLeft: 8,
  },
  foodList: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  chips: {
    flexDirection: 'row',
    gap: 6,
    flexWrap: 'wrap',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: Colors.bgInput,
  },
  chipValue: {
    fontSize: 11,
    fontWeight: '700',
  },
  chipLabel: {
    fontSize: 10,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  lowConfidence: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  lowConfidenceText: {
    fontSize: 11,
    color: Colors.warning,
  },
})
