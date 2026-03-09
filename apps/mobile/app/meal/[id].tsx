import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native'
import { router, useLocalSearchParams } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { api } from '@/lib/api'
import { Colors } from '@/constants/Colors'

export default function MealDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: ['meal', id],
    queryFn: async () => {
      const meals = await api.getMeals()
      return meals.meals.find((m) => m.id === id)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: () => api.deleteMeal(id!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['meals'] })
      queryClient.invalidateQueries({ queryKey: ['summary'] })
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      router.back()
    },
    onError: (error) => {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to delete meal')
    },
  })

  function handleDelete() {
    Alert.alert('Delete Meal', 'Are you sure you want to delete this meal?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => deleteMutation.mutate(),
      },
    ])
  }

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </SafeAreaView>
    )
  }

  if (!data) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Meal not found</Text>
      </SafeAreaView>
    )
  }

  const meal = data
  const timeString = new Date(meal.logged_at).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  const dateString = new Date(meal.logged_at).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={() => router.back()}>
          <Ionicons name="close" size={28} color={Colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.title}>Meal Details</Text>
        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={24} color={Colors.error} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Header Info */}
        <View style={styles.infoCard}>
          <Text style={styles.mealName}>
            {meal.meal_name ?? (meal.meal_type ? capitalize(meal.meal_type) : 'Meal')}
          </Text>
          <Text style={styles.dateTime}>
            {dateString} · {timeString}
          </Text>
        </View>

        {/* Calorie Summary */}
        <View style={styles.summaryCard}>
          <Text style={styles.totalCalories}>{meal.total_calories.toLocaleString()}</Text>
          <Text style={styles.caloriesLabel}>calories</Text>
        </View>

        {/* Macros */}
        <View style={styles.macrosCard}>
          <MacroItem
            label="Protein"
            value={meal.total_protein_g}
            color={Colors.protein}
          />
          <View style={styles.macroDivider} />
          <MacroItem
            label="Carbs"
            value={meal.total_carbs_g}
            color={Colors.carbs}
          />
          <View style={styles.macroDivider} />
          <MacroItem
            label="Fat"
            value={meal.total_fat_g}
            color={Colors.fat}
          />
        </View>

        {/* Foods List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Foods</Text>
          {meal.meal_foods.map((food, idx) => (
            <View key={food.id} style={styles.foodItem}>
              <View style={styles.foodHeader}>
                <Text style={styles.foodName}>{food.name}</Text>
                <Text style={styles.foodCalories}>{food.calories} kcal</Text>
              </View>
              {food.portion_description && (
                <Text style={styles.foodPortion}>{food.portion_description}</Text>
              )}
              <View style={styles.foodMacros}>
                <Text style={styles.foodMacroText}>P: {Math.round(food.protein_g)}g</Text>
                <Text style={styles.foodMacroText}>C: {Math.round(food.carbs_g)}g</Text>
                <Text style={styles.foodMacroText}>F: {Math.round(food.fat_g)}g</Text>
              </View>
            </View>
          ))}
        </View>

        {/* AI Analysis Notes */}
        {meal.analysis_notes && (
          <View style={styles.notesCard}>
            <View style={styles.notesHeader}>
              <Ionicons name="information-circle" size={20} color={Colors.info} />
              <Text style={styles.notesTitle}>AI Analysis</Text>
            </View>
            <Text style={styles.notesText}>{meal.analysis_notes}</Text>
            {meal.ai_confidence !== null && (
              <Text style={styles.confidence}>
                Confidence: {Math.round(meal.ai_confidence * 100)}%
              </Text>
            )}
          </View>
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </SafeAreaView>
  )
}

function MacroItem({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={styles.macroItem}>
      <Text style={styles.macroLabel}>{label}</Text>
      <Text style={[styles.macroValue, { color }]}>{Math.round(value)}</Text>
      <Text style={styles.macroUnit}>g</Text>
    </View>
  )
}

function capitalize(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgDark,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  closeButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  deleteButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  infoCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  mealName: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 6,
  },
  dateTime: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
  summaryCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  totalCalories: {
    fontSize: 48,
    fontWeight: '800',
    color: Colors.accent,
  },
  caloriesLabel: {
    fontSize: 16,
    color: Colors.textSecondary,
  },
  macrosCard: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  macroItem: {
    flex: 1,
    alignItems: 'center',
  },
  macroLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 6,
    fontWeight: '500',
  },
  macroValue: {
    fontSize: 24,
    fontWeight: '800',
  },
  macroUnit: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  macroDivider: {
    width: 1,
    backgroundColor: Colors.border,
    marginHorizontal: 12,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  foodItem: {
    backgroundColor: Colors.bgCard,
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  foodHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  foodName: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
    flex: 1,
  },
  foodCalories: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.accent,
  },
  foodPortion: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 8,
  },
  foodMacros: {
    flexDirection: 'row',
    gap: 12,
  },
  foodMacroText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  notesCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 14,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  notesTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  notesText: {
    fontSize: 14,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  confidence: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 8,
    fontStyle: 'italic',
  },
  errorText: {
    fontSize: 16,
    color: Colors.error,
    textAlign: 'center',
    marginTop: 40,
  },
})
