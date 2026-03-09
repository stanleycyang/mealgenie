import React, { useEffect } from 'react'
import { View, StyleSheet } from 'react-native'
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
} from 'react-native-reanimated'
import { Colors } from '@/constants/Colors'

interface ScanRingProps {
  size?: number
  isScanning?: boolean
}

export function ScanRing({ size = 280, isScanning = false }: ScanRingProps) {
  const scale = useSharedValue(1)
  const opacity = useSharedValue(0.6)
  const rotation = useSharedValue(0)

  useEffect(() => {
    if (isScanning) {
      // Pulse animation
      scale.value = withRepeat(
        withSequence(
          withTiming(1.05, { duration: 800, easing: Easing.inOut(Easing.ease) }),
          withTiming(1, { duration: 800, easing: Easing.inOut(Easing.ease) })
        ),
        -1
      )
      opacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 800 }),
          withTiming(0.4, { duration: 800 })
        ),
        -1
      )
      // Rotate the corners
      rotation.value = withRepeat(
        withTiming(360, { duration: 3000, easing: Easing.linear }),
        -1
      )
    } else {
      scale.value = withTiming(1)
      opacity.value = withTiming(0.6)
      rotation.value = withTiming(0)
    }
  }, [isScanning, scale, opacity, rotation])

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }))

  const cornerStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }))

  const cornerSize = size * 0.15
  const cornerThickness = 3
  const color = isScanning ? Colors.primary : Colors.accent

  return (
    <View style={[styles.container, { width: size, height: size }]}>
      <Animated.View
        style={[
          styles.ring,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            borderColor: color + '40',
            borderWidth: 1.5,
          },
          ringStyle,
        ]}
      />
      
      {/* Corner brackets */}
      <Animated.View style={[StyleSheet.absoluteFill, cornerStyle]}>
        {/* Top Left */}
        <View style={[styles.corner, styles.topLeft, { borderColor: color, width: cornerSize, height: cornerSize, borderTopWidth: cornerThickness, borderLeftWidth: cornerThickness }]} />
        {/* Top Right */}
        <View style={[styles.corner, styles.topRight, { borderColor: color, width: cornerSize, height: cornerSize, borderTopWidth: cornerThickness, borderRightWidth: cornerThickness }]} />
        {/* Bottom Left */}
        <View style={[styles.corner, styles.bottomLeft, { borderColor: color, width: cornerSize, height: cornerSize, borderBottomWidth: cornerThickness, borderLeftWidth: cornerThickness }]} />
        {/* Bottom Right */}
        <View style={[styles.corner, styles.bottomRight, { borderColor: color, width: cornerSize, height: cornerSize, borderBottomWidth: cornerThickness, borderRightWidth: cornerThickness }]} />
      </Animated.View>
    </View>
  )
}

const CORNER_OFFSET = '8%'

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
  },
  corner: {
    position: 'absolute',
    borderColor: Colors.primary,
  },
  topLeft: {
    top: CORNER_OFFSET,
    left: CORNER_OFFSET,
    borderTopLeftRadius: 6,
  },
  topRight: {
    top: CORNER_OFFSET,
    right: CORNER_OFFSET,
    borderTopRightRadius: 6,
  },
  bottomLeft: {
    bottom: CORNER_OFFSET,
    left: CORNER_OFFSET,
    borderBottomLeftRadius: 6,
  },
  bottomRight: {
    bottom: CORNER_OFFSET,
    right: CORNER_OFFSET,
    borderBottomRightRadius: 6,
  },
})
