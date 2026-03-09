import React from 'react'
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native'
import { useQuery } from '@tanstack/react-query'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { Ionicons } from '@expo/vector-icons'
import { api } from '@/lib/api'
import { useAppStore } from '@/lib/store'
import { CalorieRing } from '@/components/CalorieRing'
import { MacroBar } from '@/components/MacroBar'
import { MealCard } from '@/components/MealCard'
import { Colors, Gradients } from '@/constants/Colors'

export default function TodayScreen() {
  const { selectedDate, setTodaySummary } = useAppStore()

  const { data, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['summary', selectedDate],
    queryFn: () => api.getSummary(selectedDate),
  })

  React.useEffect(() => {
    if (data) setTodaySummary(data)
  }, [data, setTodaySummary])

  const consumed = data?.summary.total_calories ?? 0
  const target = data?.goals.daily_calorie_target ?? 2000
  const streak = data?.profile?.streak_days ?? 0
  const meals = data?.meals ?? []

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={refetch}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Today</Text>
            <Text style={styles.date}>
              {new Date(selectedDate).toLocaleDateString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
              })}
            </Text>
          </View>
          {streak > 0 && (
            <View style={styles.streakBadge}>
              <Text style={styles.streakEmoji}>🔥</Text>
              <Text style={styles.streakNumber}>{streak}</Text>
            </View>
          )}
        </View>

        {/* Calorie Ring */}
        <View style={styles.ringContainer}>
          <CalorieRing consumed={consumed} target={target} />
        </View>

        {/* Quick Snap CTA */}
        <TouchableOpacity
          style={styles.snapCTA}
          onPress={() => router.push('/snap')}
          activeOpacity={0.9}
        >
          <LinearGradient
            colors={Gradients.accent as [string, string]}
            style={styles.snapGradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Ionicons name="camera" size={20} color="white" />
            <Text style={styles.snapText}>Snap a Meal</Text>
            <Ionicons name="arrow-forward" size={18} color="white" />
          </LinearGradient>
        </TouchableOpacity>

        {/* Macros Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Macros</Text>
          <View style={styles.macroGrid}>
            <MacroBar
              label="Protein"
              consumed={data?.summary.total_protein_g ?? 0}
              target={data?.goals.protein_target_g ?? 150}
              color={Colors.protein}
            />
            <MacroBar
              label="Carbs"
              consumed={data?.summary.total_carbs_g ?? 0}
              target={data?.goals.carbs_target_g ?? 200}
              color={Colors.carbs}
            />
            <MacroBar
              label="Fat"
              consumed={data?.summary.total_fat_g ?? 0}
              target={data?.goals.fat_target_g ?? 65}
              color={Colors.fat}
            />
          </View>
        </View>

        {/* Recent Meals */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>
              Today's Meals ({meals.length})
            </Text>
            {meals.length > 3 && (
              <TouchableOpacity onPress={() => router.push('/history')}>
                <Text style={styles.viewAll}>View all</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {meals.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🍽️</Text>
              <Text style={styles.emptyTitle}>No meals logged yet</Text>
              <Text style={styles.emptyDesc}>
                Snap a photo to get started!
              </Text>
            </View>
          ) : (
            <View style={styles.mealsList}>
              {meals.slice(0, 5).map((meal) => (
                <MealCard key={meal.id} meal={meal} />
              ))}
            </View>
          )}
        </View>

        {/* Spacer */}
        <View style={{ height: 40 }} />
      </ScrollView>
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
  content: {
    paddingTop: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  greeting: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.textPrimary,
    letterSpacing: -0.5,
  },
  date: {
    fontSize: 14,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  streakBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  streakEmoji: {
    fontSize: 18,
  },
  streakNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  ringContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  snapCTA: {
    marginHorizontal: 20,
    marginBottom: 32,
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 4,
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  snapGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 18,
    gap: 10,
  },
  snapText: {
    fontSize: 16,
    fontWeight: '700',
    color: 'white',
    letterSpacing: 0.3,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 32,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  viewAll: {
    fontSize: 14,
    color: Colors.primary,
    fontWeight: '600',
  },
  macroGrid: {
    gap: 4,
  },
  mealsList: {
    gap: 0,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: Colors.bgCard,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: Colors.textPrimary,
    marginBottom: 4,
  },
  emptyDesc: {
    fontSize: 14,
    color: Colors.textSecondary,
  },
})
