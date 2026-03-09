import React, { useState } from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Ionicons } from '@expo/vector-icons'
import * as Haptics from 'expo-haptics'
import { api } from '@/lib/api'
import { Colors } from '@/constants/Colors'

const GOAL_TYPES = [
  { value: 'weight_loss', label: 'Weight Loss', icon: '⬇️', desc: 'Calorie deficit' },
  { value: 'muscle_gain', label: 'Muscle Gain', icon: '💪', desc: 'Calorie surplus + high protein' },
  { value: 'maintain', label: 'Maintain', icon: '⚖️', desc: 'Balanced nutrition' },
  { value: 'athletic_performance', label: 'Performance', icon: '🏃', desc: 'Optimized for training' },
]

export default function GoalsScreen() {
  const queryClient = useQueryClient()

  const { data } = useQuery({
    queryKey: ['goals'],
    queryFn: () => api.getGoals(),
  })

  const goals = data?.goals

  const [goalType, setGoalType] = useState(goals?.goal_type ?? 'maintain')
  const [dailyCalories, setDailyCalories] = useState(String(goals?.daily_calorie_target ?? 2000))
  const [protein, setProtein] = useState(String(goals?.protein_target_g ?? 150))
  const [carbs, setCarbs] = useState(String(goals?.carbs_target_g ?? 200))
  const [fat, setFat] = useState(String(goals?.fat_target_g ?? 65))

  const updateMutation = useMutation({
    mutationFn: (newGoals: any) => api.updateGoals(newGoals),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['goals'] })
      queryClient.invalidateQueries({ queryKey: ['summary'] })
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
      Alert.alert('Success', 'Your goals have been updated!')
    },
    onError: (error) => {
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to update goals')
    },
  })

  function handleSave() {
    const cals = parseInt(dailyCalories)
    const p = parseFloat(protein)
    const c = parseFloat(carbs)
    const f = parseFloat(fat)

    if (isNaN(cals) || isNaN(p) || isNaN(c) || isNaN(f)) {
      Alert.alert('Invalid input', 'Please enter valid numbers for all fields')
      return
    }

    updateMutation.mutate({
      goal_type: goalType,
      daily_calorie_target: cals,
      protein_target_g: p,
      carbs_target_g: c,
      fat_target_g: f,
    })
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Goals</Text>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Goal Type Selector */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Goal Type</Text>
            <View style={styles.goalTypeGrid}>
              {GOAL_TYPES.map((gt) => (
                <TouchableOpacity
                  key={gt.value}
                  style={[
                    styles.goalTypeCard,
                    goalType === gt.value && styles.goalTypeCardActive,
                  ]}
                  onPress={() => setGoalType(gt.value as any)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.goalTypeIcon}>{gt.icon}</Text>
                  <Text style={[
                    styles.goalTypeLabel,
                    goalType === gt.value && styles.goalTypeLabelActive,
                  ]}>
                    {gt.label}
                  </Text>
                  <Text style={styles.goalTypeDesc}>{gt.desc}</Text>
                  {goalType === gt.value && (
                    <View style={styles.checkmark}>
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Calorie Target */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Daily Calorie Target</Text>
            <View style={styles.inputRow}>
              <TextInput
                style={styles.input}
                value={dailyCalories}
                onChangeText={setDailyCalories}
                keyboardType="number-pad"
                placeholder="2000"
                placeholderTextColor={Colors.textDim}
              />
              <Text style={styles.inputUnit}>kcal</Text>
            </View>
          </View>

          {/* Macros */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Macro Targets</Text>
            
            <View style={styles.macroInputCard}>
              <View style={styles.macroInputRow}>
                <View style={styles.macroLabelRow}>
                  <View style={[styles.macroDot, { backgroundColor: Colors.protein }]} />
                  <Text style={styles.macroLabel}>Protein</Text>
                </View>
                <View style={styles.macroInputGroup}>
                  <TextInput
                    style={styles.macroInput}
                    value={protein}
                    onChangeText={setProtein}
                    keyboardType="decimal-pad"
                    placeholder="150"
                    placeholderTextColor={Colors.textDim}
                  />
                  <Text style={styles.macroUnit}>g</Text>
                </View>
              </View>

              <View style={styles.macroInputRow}>
                <View style={styles.macroLabelRow}>
                  <View style={[styles.macroDot, { backgroundColor: Colors.carbs }]} />
                  <Text style={styles.macroLabel}>Carbs</Text>
                </View>
                <View style={styles.macroInputGroup}>
                  <TextInput
                    style={styles.macroInput}
                    value={carbs}
                    onChangeText={setCarbs}
                    keyboardType="decimal-pad"
                    placeholder="200"
                    placeholderTextColor={Colors.textDim}
                  />
                  <Text style={styles.macroUnit}>g</Text>
                </View>
              </View>

              <View style={styles.macroInputRow}>
                <View style={styles.macroLabelRow}>
                  <View style={[styles.macroDot, { backgroundColor: Colors.fat }]} />
                  <Text style={styles.macroLabel}>Fat</Text>
                </View>
                <View style={styles.macroInputGroup}>
                  <TextInput
                    style={styles.macroInput}
                    value={fat}
                    onChangeText={setFat}
                    keyboardType="decimal-pad"
                    placeholder="65"
                    placeholderTextColor={Colors.textDim}
                  />
                  <Text style={styles.macroUnit}>g</Text>
                </View>
              </View>
            </View>

            <Text style={styles.macroNote}>
              💡 Total: {Math.round((parseFloat(protein) || 0) * 4 + (parseFloat(carbs) || 0) * 4 + (parseFloat(fat) || 0) * 9)} kcal from macros
            </Text>
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, updateMutation.isPending && styles.saveButtonDisabled]}
            onPress={handleSave}
            disabled={updateMutation.isPending}
          >
            <Text style={styles.saveButtonText}>
              {updateMutation.isPending ? 'Saving...' : 'Save Goals'}
            </Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </View>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.bgDark,
  },
  container: {
    flex: 1,
    backgroundColor: Colors.bgDark,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 12,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
  },
  section: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 12,
  },
  goalTypeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  goalTypeCard: {
    width: '48%',
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: Colors.border,
    position: 'relative',
  },
  goalTypeCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.bgInput,
  },
  goalTypeIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  goalTypeLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  goalTypeLabelActive: {
    color: Colors.primary,
  },
  goalTypeDesc: {
    fontSize: 11,
    color: Colors.textSecondary,
  },
  checkmark: {
    position: 'absolute',
    top: 12,
    right: 12,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.bgInput,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 18,
    fontWeight: '600',
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inputUnit: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  macroInputCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 14,
    padding: 16,
    gap: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  macroInputRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  macroLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  macroDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  macroLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  macroInputGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  macroInput: {
    backgroundColor: Colors.bgInput,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    minWidth: 80,
    textAlign: 'right',
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  macroUnit: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.textSecondary,
    width: 20,
  },
  macroNote: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 8,
    fontStyle: 'italic',
  },
  saveButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  saveButtonDisabled: {
    opacity: 0.5,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
})
