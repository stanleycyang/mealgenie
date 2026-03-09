import { create } from 'zustand'
import type { Session, User } from '@supabase/supabase-js'
import type { UserGoals, DailySummaryResponse } from './api'

interface AuthState {
  session: Session | null
  user: User | null
  isLoading: boolean
  setSession: (session: Session | null) => void
  setLoading: (loading: boolean) => void
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  user: null,
  isLoading: true,
  setSession: (session) => set({ session, user: session?.user ?? null }),
  setLoading: (isLoading) => set({ isLoading }),
}))

interface AppState {
  goals: UserGoals | null
  todaySummary: DailySummaryResponse | null
  selectedDate: string
  setGoals: (goals: UserGoals | null) => void
  setTodaySummary: (summary: DailySummaryResponse | null) => void
  setSelectedDate: (date: string) => void
}

export const useAppStore = create<AppState>((set) => ({
  goals: null,
  todaySummary: null,
  selectedDate: new Date().toISOString().split('T')[0],
  setGoals: (goals) => set({ goals }),
  setTodaySummary: (todaySummary) => set({ todaySummary }),
  setSelectedDate: (selectedDate) => set({ selectedDate }),
}))
