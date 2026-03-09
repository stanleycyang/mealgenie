import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { analyzeMealImage } from '@/lib/openai'
import { supabaseAdmin } from '@/lib/supabase'
import { getAuthUser, unauthorizedResponse } from '@/lib/auth'

const AnalyzeRequestSchema = z.object({
  image: z.string().min(1, 'Image data is required'), // base64 encoded
  mime_type: z.enum(['image/jpeg', 'image/png', 'image/webp']).optional().default('image/jpeg'),
  meal_type: z.enum(['breakfast', 'lunch', 'dinner', 'snack']).optional(),
  save: z.boolean().optional().default(true), // whether to save to DB
})

export async function POST(req: NextRequest) {
  // OPTIONS preflight
  if (req.method === 'OPTIONS') {
    return new NextResponse(null, { status: 200 })
  }

  const auth = await getAuthUser(req)
  if (!auth) return unauthorizedResponse()

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const parsed = AnalyzeRequestSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Validation failed', details: parsed.error.flatten() },
      { status: 400 }
    )
  }

  const { image, mime_type, meal_type, save } = parsed.data

  try {
    // Analyze with GPT-4o vision
    const analysis = await analyzeMealImage(image, mime_type)

    if (!save) {
      return NextResponse.json({ analysis })
    }

    // Save meal log to Supabase
    const { data: mealLog, error: mealError } = await supabaseAdmin
      .from('meal_logs')
      .insert({
        user_id: auth.user.id,
        meal_type: meal_type ?? null,
        total_calories: analysis.total_calories,
        total_protein_g: analysis.total_protein_g,
        total_carbs_g: analysis.total_carbs_g,
        total_fat_g: analysis.total_fat_g,
        total_fiber_g: analysis.total_fiber_g,
        analysis_notes: analysis.analysis_notes,
        ai_confidence: analysis.overall_confidence,
        logged_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (mealError) {
      console.error('Failed to save meal log:', mealError)
      // Return analysis even if save fails
      return NextResponse.json({ analysis, saved: false, error: 'Failed to save meal' })
    }

    // Save individual food items
    if (analysis.foods.length > 0) {
      const foodItems = analysis.foods.map((food) => ({
        meal_log_id: mealLog.id,
        name: food.name,
        portion_description: food.portion,
        quantity: 1,
        calories: food.calories,
        protein_g: food.protein_g,
        carbs_g: food.carbs_g,
        fat_g: food.fat_g,
        fiber_g: food.fiber_g,
        sugar_g: food.sugar_g ?? null,
        sodium_mg: food.sodium_mg ?? null,
        saturated_fat_g: food.saturated_fat_g ?? null,
        confidence_score: food.confidence,
      }))

      await supabaseAdmin.from('meal_foods').insert(foodItems)
    }

    return NextResponse.json({
      analysis,
      meal_log_id: mealLog.id,
      saved: true,
    })
  } catch (error) {
    console.error('Analysis error:', error)
    
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Failed to parse AI response. Please try again.' },
        { status: 500 }
      )
    }

    return NextResponse.json(
      { error: 'Failed to analyze meal. Please try again.' },
      { status: 500 }
    )
  }
}
