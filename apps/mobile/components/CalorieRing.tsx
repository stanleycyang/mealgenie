import React from 'react'
import { View, Text, StyleSheet } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg'
import { Colors } from '@/constants/Colors'

interface CalorieRingProps {
  consumed: number
  target: number
  size?: number
  strokeWidth?: number
}

export function CalorieRing({ consumed, target, size = 200, strokeWidth = 16 }: CalorieRingProps) {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const percentage = Math.min(consumed / target, 1)
  const strokeDashoffset = circumference - percentage * circumference
  const remaining = Math.max(target - consumed, 0)
  const isOver = consumed > target
  const center = size / 2

  return (
    <View style={styles.container}>
      <Svg width={size} height={size} style={styles.svg}>
        <Defs>
          <LinearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <Stop offset="0%" stopColor={isOver ? Colors.error : Colors.accent} />
            <Stop offset="100%" stopColor={isOver ? '#FF6B35' : Colors.primary} />
          </LinearGradient>
        </Defs>
        {/* Background track */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={Colors.bgInput}
          strokeWidth={strokeWidth}
        />
        {/* Progress arc */}
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="url(#ringGradient)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90, ${center}, ${center})`}
        />
      </Svg>
      <View style={[styles.textContainer, { width: size, height: size }]}>
        <Text style={styles.remainingLabel}>
          {isOver ? 'Over by' : 'Remaining'}
        </Text>
        <Text style={[styles.remainingCalories, isOver && styles.overCalories]}>
          {Math.abs(remaining).toLocaleString()}
        </Text>
        <Text style={styles.calorieUnit}>kcal</Text>
        <View style={styles.divider} />
        <Text style={styles.consumedText}>
          {consumed.toLocaleString()} / {target.toLocaleString()}
        </Text>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  svg: {
    position: 'absolute',
  },
  textContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
  },
  remainingLabel: {
    fontSize: 12,
    color: Colors.textSecondary,
    letterSpacing: 1,
    textTransform: 'uppercase',
    fontWeight: '500',
  },
  remainingCalories: {
    fontSize: 42,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 48,
  },
  overCalories: {
    color: Colors.error,
  },
  calorieUnit: {
    fontSize: 14,
    color: Colors.textSecondary,
    fontWeight: '500',
  },
  divider: {
    width: 40,
    height: 1,
    backgroundColor: Colors.border,
    marginVertical: 8,
  },
  consumedText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
})
