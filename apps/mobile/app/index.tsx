import { useEffect } from 'react'
import { Redirect } from 'expo-router'
import { useAuthStore } from '@/lib/store'
import { View, ActivityIndicator } from 'react-native'
import { Colors } from '@/constants/Colors'

export default function Index() {
  const { session, isLoading } = useAuthStore()

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bgDark, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={Colors.primary} size="large" />
      </View>
    )
  }

  if (!session) {
    return <Redirect href="/auth/login" />
  }

  return <Redirect href="/(tabs)" />
}
