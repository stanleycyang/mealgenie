import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getAuthUser, unauthorizedResponse } from '@/lib/auth'

// GET /api/summary?date=YYYY-MM-DD
// Returns daily calorie/macro summary + goal progress
export async function GET(req: NextRequest) {
  const auth = await getAuthUser(req)
  if (!auth) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const date = searchParams.get('date') ?? new Date().toISOString().split('T')[0]

  // Get daily summary
  const { data: summary } = await supabaseAdmin
    .from('daily_summaries')
    .select('*')
    .eq('user_id', auth.user.id)
    .eq('summary_date', date)
    .single()

  // Get active goals
  const { data: goals } = await supabaseAdmin
    .from('user_goals')
    .select('*')
    .eq('user_id', auth.user.id)
    .eq('is_active', true)
    .single()

  // Get user profile (streak info)
  const { data: profile } = await supabaseAdmin
    .from('profiles')
    .select('streak_days, longest_streak, display_name, avatar_url')
    .eq('id', auth.user.id)
    .single()

  // Get meals for the day with foods
  const { data: meals } = await supabaseAdmin
    .from('meal_logs')
    .select(`*, meal_foods (*)`)
    .eq('user_id', auth.user.id)
    .gte('logged_at', `${date}T00:00:00.000Z`)
    .lt('logged_at', `${date}T23:59:59.999Z`)
    .order('logged_at', { ascending: false })

  // Calculate remaining calories
  const consumed = summary?.total_calories ?? 0
  const target = goals?.daily_calorie_target ?? 2000
  const remaining = target - consumed

  // Get last 7 days for sparkline
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)
  
  const { data: weeklyData } = await supabaseAdmin
    .from('daily_summaries')
    .select('summary_date, total_calories, total_protein_g, total_carbs_g, total_fat_g')
    .eq('user_id', auth.user.id)
    .gte('summary_date', sevenDaysAgo.toISOString().split('T')[0])
    .lte('summary_date', date)
    .order('summary_date', { ascending: true })

  return NextResponse.json({
    date,
    summary: summary ?? {
      total_calories: 0,
      total_protein_g: 0,
      total_carbs_g: 0,
      total_fat_g: 0,
      total_fiber_g: 0,
      meal_count: 0,
    },
    goals: goals ?? {
      daily_calorie_target: 2000,
      protein_target_g: 150,
      carbs_target_g: 200,
      fat_target_g: 65,
    },
    remaining_calories: remaining,
    calorie_percentage: Math.min(Math.round((consumed / target) * 100), 100),
    meals: meals ?? [],
    profile,
    weekly_trend: weeklyData ?? [],
  })
}
