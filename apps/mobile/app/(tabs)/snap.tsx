import React, { useState, useRef } from 'react'
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  ScrollView,
  Modal,
} from 'react-native'
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera'
import * as ImageManipulator from 'expo-image-manipulator'
import * as Haptics from 'expo-haptics'
import { Ionicons } from '@expo/vector-icons'
import { router } from 'expo-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { ScanRing } from '@/components/ScanRing'
import { Colors } from '@/constants/Colors'

export default function SnapScreen() {
  const [permission, requestPermission] = useCameraPermissions()
  const [facing, setFacing] = useState<CameraType>('back')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [showResults, setShowResults] = useState(false)
  const [analysis, setAnalysis] = useState<any>(null)
  const cameraRef = useRef<CameraView>(null)
  const queryClient = useQueryClient()

  const analyzeMutation = useMutation({
    mutationFn: (base64: string) => api.analyzeMeal(base64, 'image/jpeg'),
    onSuccess: (data) => {
      setAnalysis(data)
      setShowResults(true)
      setIsAnalyzing(false)
      queryClient.invalidateQueries({ queryKey: ['summary'] })
      queryClient.invalidateQueries({ queryKey: ['meals'] })
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)
    },
    onError: (error) => {
      setIsAnalyzing(false)
      Alert.alert('Analysis failed', error instanceof Error ? error.message : 'Please try again')
    },
  })

  async function handleSnap() {
    if (!cameraRef.current) return

    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)
      setIsAnalyzing(true)

      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.8,
        base64: false,
      })

      if (!photo?.uri) {
        throw new Error('Failed to capture photo')
      }

      // Resize to max 1024px to reduce API payload
      const manipulated = await ImageManipulator.manipulateAsync(
        photo.uri,
        [{ resize: { width: 1024 } }],
        { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG, base64: true }
      )

      if (!manipulated.base64) {
        throw new Error('Failed to encode image')
      }

      analyzeMutation.mutate(manipulated.base64)
    } catch (err) {
      setIsAnalyzing(false)
      Alert.alert('Error', err instanceof Error ? err.message : 'Failed to snap photo')
    }
  }

  function toggleCameraFacing() {
    setFacing((current) => (current === 'back' ? 'front' : 'back'))
  }

  function closeResults() {
    setShowResults(false)
    setAnalysis(null)
  }

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator color={Colors.primary} />
      </SafeAreaView>
    )
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={64} color={Colors.textMuted} />
          <Text style={styles.permissionTitle}>Camera Access Needed</Text>
          <Text style={styles.permissionDesc}>
            MealGenie needs camera access to snap photos of your meals for AI nutrition analysis.
          </Text>
          <TouchableOpacity style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <View style={styles.container}>
      <CameraView ref={cameraRef} style={styles.camera} facing={facing}>
        {/* Top bar */}
        <SafeAreaView style={styles.topBar}>
          <TouchableOpacity style={styles.iconButton} onPress={() => router.back()}>
            <Ionicons name="close" size={28} color="white" />
          </TouchableOpacity>
          <Text style={styles.title}>Snap Your Meal</Text>
          <TouchableOpacity style={styles.iconButton} onPress={toggleCameraFacing}>
            <Ionicons name="camera-reverse" size={28} color="white" />
          </TouchableOpacity>
        </SafeAreaView>

        {/* Scan ring overlay */}
        <View style={styles.overlay}>
          <ScanRing isScanning={isAnalyzing} size={280} />
          {!isAnalyzing && (
            <Text style={styles.hint}>Position your meal in the circle</Text>
          )}
          {isAnalyzing && (
            <View style={styles.analyzingContainer}>
              <ActivityIndicator color={Colors.primary} size="large" />
              <Text style={styles.analyzingText}>Analyzing meal...</Text>
            </View>
          )}
        </View>

        {/* Bottom controls */}
        <View style={styles.bottomBar}>
          <View style={{ width: 60 }} />
          <TouchableOpacity
            style={[styles.snapButton, isAnalyzing && styles.snapButtonDisabled]}
            onPress={handleSnap}
            disabled={isAnalyzing}
            activeOpacity={0.8}
          >
            <View style={styles.snapButtonInner} />
          </TouchableOpacity>
          <View style={{ width: 60 }} />
        </View>
      </CameraView>

      {/* Results Modal */}
      <Modal
        visible={showResults}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeResults}
      >
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Analysis Complete ✨</Text>
            <TouchableOpacity onPress={closeResults}>
              <Ionicons name="close-circle" size={32} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {analysis && (
              <>
                {/* Summary */}
                <View style={styles.summaryCard}>
                  <Text style={styles.totalCalories}>
                    {analysis.analysis.total_calories.toLocaleString()}
                  </Text>
                  <Text style={styles.caloriesLabel}>calories</Text>
                  <View style={styles.macroRow}>
                    <MacroChip
                      label="Protein"
                      value={Math.round(analysis.analysis.total_protein_g)}
                      color={Colors.protein}
                    />
                    <MacroChip
                      label="Carbs"
                      value={Math.round(analysis.analysis.total_carbs_g)}
                      color={Colors.carbs}
                    />
                    <MacroChip
                      label="Fat"
                      value={Math.round(analysis.analysis.total_fat_g)}
                      color={Colors.fat}
                    />
                  </View>
                </View>

                {/* Foods list */}
                <Text style={styles.foodsTitle}>Detected Foods</Text>
                {analysis.analysis.foods.map((food: any, idx: number) => (
                  <View key={idx} style={styles.foodItem}>
                    <View style={styles.foodHeader}>
                      <Text style={styles.foodName}>{food.name}</Text>
                      <Text style={styles.foodCalories}>{food.calories} kcal</Text>
                    </View>
                    <Text style={styles.foodPortion}>{food.portion}</Text>
                    <View style={styles.foodMacros}>
                      <Text style={styles.foodMacroText}>P: {Math.round(food.protein_g)}g</Text>
                      <Text style={styles.foodMacroText}>C: {Math.round(food.carbs_g)}g</Text>
                      <Text style={styles.foodMacroText}>F: {Math.round(food.fat_g)}g</Text>
                      <View style={styles.confidence}>
                        <Ionicons
                          name={food.confidence > 0.8 ? 'checkmark-circle' : 'help-circle'}
                          size={14}
                          color={food.confidence > 0.8 ? Colors.success : Colors.warning}
                        />
                        <Text style={styles.confidenceText}>
                          {Math.round(food.confidence * 100)}%
                        </Text>
                      </View>
                    </View>
                  </View>
                ))}

                {/* Notes */}
                {analysis.analysis.analysis_notes && (
                  <View style={styles.notesCard}>
                    <Ionicons name="information-circle" size={20} color={Colors.info} />
                    <Text style={styles.notesText}>{analysis.analysis.analysis_notes}</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.doneButton}
                  onPress={() => {
                    closeResults()
                    router.push('/(tabs)')
                  }}
                >
                  <Text style={styles.doneButtonText}>Done</Text>
                </TouchableOpacity>

                <View style={{ height: 40 }} />
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </View>
  )
}

function MacroChip({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <View style={[styles.chip, { borderColor: color + '40' }]}>
      <Text style={[styles.chipLabel, { color }]}>{label}</Text>
      <Text style={styles.chipValue}>{value}g</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bgDark,
  },
  camera: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  iconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: 22,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hint: {
    marginTop: 24,
    fontSize: 14,
    color: 'white',
    fontWeight: '500',
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  analyzingContainer: {
    marginTop: 24,
    alignItems: 'center',
    gap: 12,
  },
  analyzingText: {
    fontSize: 15,
    color: 'white',
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  bottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingBottom: 40,
  },
  snapButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'white',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: Colors.primary,
  },
  snapButtonDisabled: {
    opacity: 0.5,
  },
  snapButtonInner: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.primary,
  },
  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  permissionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 24,
    marginBottom: 12,
  },
  permissionDesc: {
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
  },
  permissionButton: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  permissionButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: Colors.bgDark,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  modalContent: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  summaryCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: 20,
    padding: 24,
    alignItems: 'center',
    marginBottom: 24,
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
    marginBottom: 16,
  },
  macroRow: {
    flexDirection: 'row',
    gap: 10,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    backgroundColor: Colors.bgInput,
  },
  chipLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  chipValue: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  foodsTitle: {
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
    alignItems: 'center',
  },
  foodMacroText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  confidence: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 'auto',
  },
  confidenceText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  notesCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: Colors.bgCard,
    padding: 16,
    borderRadius: 14,
    marginTop: 8,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  notesText: {
    flex: 1,
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  doneButton: {
    backgroundColor: Colors.primary,
    paddingVertical: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  doneButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
  },
})
