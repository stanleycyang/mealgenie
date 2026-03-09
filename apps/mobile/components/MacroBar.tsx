import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { Colors } from '@/constants/Colors'

interface MacroBarProps {
  label: string
  consumed: number
  target: number
  color: string
  unit?: string
}

export function MacroBar({ label, consumed, target, color, unit = 'g' }: MacroBarProps) {
  const percentage = Math.min(consumed / target, 1)
  const progress = useSharedValue(0)

  React.useEffect(() => {
    progress.value = withSpring(percentage, { damping: 15, stiffness: 100 })
  }, [percentage, progress])

  const animatedStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }))

  const isOver = consumed > target

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.labelRow}>
          <View style={[styles.dot, { backgroundColor: color }]} />
          <Text style={styles.label}>{label}</Text>
        </View>
        <Text style={[styles.values, isOver && styles.overValues]}>
          {Math.round(consumed)}{unit}
          <Text style={styles.target}> / {target}{unit}</Text>
        </Text>
      </View>
      <View style={styles.track}>
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: isOver ? Colors.error : color },
            animatedStyle,
          ]}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 12,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  label: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  values: {
    fontSize: 13,
    color: Colors.textPrimary,
    fontWeight: '600',
  },
  overValues: {
    color: Colors.error,
  },
  target: {
    color: Colors.textMuted,
    fontWeight: '400',
  },
  track: {
    height: 6,
    backgroundColor: Colors.bgInput,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
})
