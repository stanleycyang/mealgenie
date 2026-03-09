export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type GoalType = 'weight_loss' | 'muscle_gain' | 'maintain' | 'athletic_performance'

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string
          display_name: string | null
          avatar_url: string | null
          streak_days: number
          longest_streak: number
          last_logged_date: string | null
          timezone: string
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['profiles']['Row'], 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['profiles']['Insert']>
      }
      user_goals: {
        Row: {
          id: string
          user_id: string
          goal_type: GoalType
          daily_calorie_target: number
          protein_target_g: number
          carbs_target_g: number
          fat_target_g: number
          fiber_target_g: number
          current_weight_kg: number | null
          target_weight_kg: number | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['user_goals']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['user_goals']['Insert']>
      }
      meal_logs: {
        Row: {
          id: string
          user_id: string
          photo_url: string | null
          photo_storage_path: string | null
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
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['meal_logs']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['meal_logs']['Insert']>
      }
      meal_foods: {
        Row: {
          id: string
          meal_log_id: string
          name: string
          portion_description: string | null
          quantity: number
          unit: string | null
          calories: number
          protein_g: number
          carbs_g: number
          fat_g: number
          fiber_g: number
          sugar_g: number | null
          sodium_mg: number | null
          saturated_fat_g: number | null
          cholesterol_mg: number | null
          vitamin_c_mg: number | null
          calcium_mg: number | null
          iron_mg: number | null
          potassium_mg: number | null
          confidence_score: number | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['meal_foods']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['meal_foods']['Insert']>
      }
      daily_summaries: {
        Row: {
          id: string
          user_id: string
          summary_date: string
          total_calories: number
          total_protein_g: number
          total_carbs_g: number
          total_fat_g: number
          total_fiber_g: number
          meal_count: number
          water_ml: number
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['daily_summaries']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['daily_summaries']['Insert']>
      }
    }
  }
}
