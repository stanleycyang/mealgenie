import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { supabaseAdmin } from '@/lib/supabase'
import { getAuthUser, unauthorizedResponse } from '@/lib/auth'

// GET /api/goals
export async function GET(req: NextRequest) {
  const auth = await getAuthUser(req)
  if (!auth) return unauthorizedResponse()

  const { data, error } = await supabaseAdmin
    .from('user_goals')
    .select('*')
    .eq('user_id', auth.user.id)
    .eq('is_active', true)
    .single()

  if (error) {
    return NextResponse.json({ goals: null })
  }

  return NextResponse.json({ goals: data })
}

const UpdateGoalsSchema = z.object({
  goal_type: z.enum(['weight_loss', 'muscle_gain', 'maintain', 'athletic_performance']).optional(),
  daily_calorie_target: z.number().int().min(500).max(10000).optional(),
  protein_target_g: z.number().min(0).max(500).optional(),
  carbs_target_g: z.number().min(0).max(1000).optional(),
  fat_target_g: z.number().min(0).max(500).optional(),
  fiber_target_g: z.number().min(0).max(100).optional(),
  current_weight_kg: z.number().positive().optional(),
  target_weight_kg: z.number().positive().optional(),
})

// PUT /api/goals
export async function PUT(req: NextRequest) {
  const auth = await getAuthUser(req)
  if (!auth) return unauthorizedResponse()

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = UpdateGoalsSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  // Upsert active goals
  const { data, error } = await supabaseAdmin
    .from('user_goals')
    .upsert(
      {
        user_id: auth.user.id,
        ...parsed.data,
        is_active: true,
        updated_at: new Date().toISOString(),
      },
      {
        onConflict: 'user_id,is_active',
      }
    )
    .select()
    .single()

  if (error) {
    console.error('Goals update error:', error)
    return NextResponse.json({ error: 'Failed to update goals' }, { status: 500 })
  }

  return NextResponse.json({ goals: data })
}
