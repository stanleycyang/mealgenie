const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3001'

class ApiClient {
  private token: string | null = null

  setToken(token: string | null) {
    this.token = token
  }

  private async request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    }

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`
    }

    const res = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
    })

    if (!res.ok) {
      const error = await res.json().catch(() => ({ error: 'Unknown error' }))
      throw new Error(error.error ?? `HTTP ${res.status}`)
    }

    return res.json() as Promise<T>
  }

  // Analyze meal image
  async analyzeMeal(imageBase64: string, mimeType = 'image/jpeg', mealType?: string) {
    return this.request<{
      analysis: {
        foods: Array<{
          name: string
          portion: string
          calories: number
          protein_g: number
          carbs_g: number
          fat_g: number
          fiber_g: number
          confidence: number
        }>
        total_calories: number
        total_protein_g: number
        total_carbs_g: number
        total_fat_g: number
        total_fiber_g: number
        analysis_notes: string
        overall_confidence: number
      }
      meal_log_id?: string
      saved: boolean
    }>('/api/analyze', {
      method: 'POST',
      body: JSON.stringify({
        image: imageBase64,
        mime_type: mimeType,
        meal_type: mealType,
        save: true,
      }),
    })
  }

  // Get meals for a date
  async getMeals(date?: string, limit = 20) {
    const params = new URLSearchParams()
    if (date) params.set('date', date)
    params.set('limit', String(limit))
    return this.request<{ meals: MealLog[] }>(`/api/meals?${params}`)
  }

  // Get daily summary
  async getSummary(date?: string) {
    const params = new URLSearchParams()
    if (date) params.set('date', date)
    return this.request<DailySummaryResponse>(`/api/summary?${params}`)
  }

  // Get goals
  async getGoals() {
    return this.request<{ goals: UserGoals | null }>('/api/goals')
  }

  // Update goals
  async updateGoals(goals: Partial<UserGoals>) {
    return this.request<{ goals: UserGoals }>('/api/goals', {
      method: 'PUT',
      body: JSON.stringify(goals),
    })
  }

  // Delete meal
  async deleteMeal(id: string) {
    return this.request<{ success: boolean }>(`/api/meals/${id}`, { method: 'DELETE' })
  }
}

export const api = new ApiClient()

// Types
export interface MealFood {
  id: string
  meal_log_id: string
  name: string
  portion_description: string | null
  quantity: number
  calories: number
  protein_g: number
  carbs_g: number
  fat_g: number
  fiber_g: number
}

export interface MealLog {
  id: string
  user_id: string
  photo_url: string | null
  meal_name: string | null
  meal_type: string | null
  logged_at: string
  total_calories: number
  total_protein_g: number
  total_carbs_g: number
  total_fat_g: number
  total_fiber_g: number
  analysis_notes: string | null
  ai_confidence: number | null
  is_verified: boolean
  notes: string | null
  meal_foods: MealFood[]
}

export interface UserGoals {
  id: string
  user_id: string
  goal_type: 'weight_loss' | 'muscle_gain' | 'maintain' | 'athletic_performance'
  daily_calorie_target: number
  protein_target_g: number
  carbs_target_g: number
  fat_target_g: number
  fiber_target_g: number
  current_weight_kg: number | null
  target_weight_kg: number | null
}

export interface DailySummaryResponse {
  date: string
  summary: {
    total_calories: number
    total_protein_g: number
    total_carbs_g: number
    total_fat_g: number
    total_fiber_g: number
    meal_count: number
  }
  goals: {
    daily_calorie_target: number
    protein_target_g: number
    carbs_target_g: number
    fat_target_g: number
  }
  remaining_calories: number
  calorie_percentage: number
  meals: MealLog[]
  profile: {
    streak_days: number
    longest_streak: number
    display_name: string | null
    avatar_url: string | null
  } | null
  weekly_trend: Array<{
    summary_date: string
    total_calories: number
    total_protein_g: number
    total_carbs_g: number
    total_fat_g: number
  }>
}
