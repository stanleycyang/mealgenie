import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { supabaseAdmin } from '@/lib/supabase'
import { getAuthUser, unauthorizedResponse } from '@/lib/auth'

// GET /api/meals?date=YYYY-MM-DD&limit=20&offset=0
export async function GET(req: NextRequest) {
  const auth = await getAuthUser(req)
  if (!auth) return unauthorizedResponse()

  const { searchParams } = new URL(req.url)
  const date = searchParams.get('date')
  const limit = Math.min(parseInt(searchParams.get('limit') ?? '20'), 100)
  const offset = parseInt(searchParams.get('offset') ?? '0')

  let query = supabaseAdmin
    .from('meal_logs')
    .select(`
      *,
      meal_foods (*)
    `)
    .eq('user_id', auth.user.id)
    .order('logged_at', { ascending: false })
    .limit(limit)
    .range(offset, offset + limit - 1)

  if (date) {
    // Filter by date in user's timezone (simplified - proper impl would use timezone)
    query = query
      .gte('logged_at', `${date}T00:00:00.000Z`)
      .lt('logged_at', `${date}T23:59:59.999Z`)
  }

  const { data, error } = await query

  if (error) {
    return NextResponse.json({ error: 'Failed to fetch meals' }, { status: 500 })
  }

  return NextResponse.json({ meals: data })
}

const CreateMealSchema = z.object({
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).optional(),
  meal_name: z.string().optional(),
  notes: z.string().optional(),
  logged_at: z.string().optional(), // ISO date string
  foods: z.array(z.object({
    name: z.string(),
    portion_description: z.string().optional(),
    quantity: z.number().positive().default(1),
    unit: z.string().optional(),
    calories: z.number().nonnegative(),
    protein_g: z.number().nonnegative().default(0),
    carbs_g: z.number().nonnegative().default(0),
    fat_g: z.number().nonnegative().default(0),
    fiber_g: z.number().nonnegative().default(0),
  })).min(1),
})

// POST /api/meals — manual meal creation
export async function POST(req: NextRequest) {
  const auth = await getAuthUser(req)
  if (!auth) return unauthorizedResponse()

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = CreateMealSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
  }

  const { foods, meal_type, meal_name, notes, logged_at } = parsed.data

  const totals = foods.reduce(
    (acc, food) => ({
      calories: acc.calories + food.calories * food.quantity,
      protein_g: acc.protein_g + food.protein_g * food.quantity,
      carbs_g: acc.carbs_g + food.carbs_g * food.quantity,
      fat_g: acc.fat_g + food.fat_g * food.quantity,
      fiber_g: acc.fiber_g + food.fiber_g * food.quantity,
    }),
    { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0, fiber_g: 0 }
  )

  const { data: mealLog, error: mealError } = await supabaseAdmin
    .from('meal_logs')
    .insert({
      user_id: auth.user.id,
      meal_type: meal_type ?? null,
      meal_name: meal_name ?? null,
      notes: notes ?? null,
      logged_at: logged_at ?? new Date().toISOString(),
      total_calories: Math.round(totals.calories),
      total_protein_g: totals.protein_g,
      total_carbs_g: totals.carbs_g,
      total_fat_g: totals.fat_g,
      total_fiber_g: totals.fiber_g,
      is_verified: true,
    })
    .select()
    .single()

  if (mealError) {
    return NextResponse.json({ error: 'Failed to create meal' }, { status: 500 })
  }

  const foodItems = foods.map((food) => ({
    meal_log_id: mealLog.id,
    name: food.name,
    portion_description: food.portion_description ?? null,
    quantity: food.quantity,
    unit: food.unit ?? null,
    calories: food.calories,
    protein_g: food.protein_g,
    carbs_g: food.carbs_g,
    fat_g: food.fat_g,
    fiber_g: food.fiber_g,
  }))

  const { data: savedFoods, error: foodsError } = await supabaseAdmin
    .from('meal_foods')
    .insert(foodItems)
    .select()

  if (foodsError) {
    console.error('Failed to save foods:', foodsError)
  }

  return NextResponse.json({
    meal: { ...mealLog, meal_foods: savedFoods ?? [] },
  }, { status: 201 })
}
