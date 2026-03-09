import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getAuthUser, unauthorizedResponse } from '@/lib/auth'

// GET /api/meals/:id
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser(req)
  if (!auth) return unauthorizedResponse()

  const { id } = await params

  const { data, error } = await supabaseAdmin
    .from('meal_logs')
    .select(`*, meal_foods (*)`)
    .eq('id', id)
    .eq('user_id', auth.user.id)
    .single()

  if (error || !data) {
    return NextResponse.json({ error: 'Meal not found' }, { status: 404 })
  }

  return NextResponse.json({ meal: data })
}

// DELETE /api/meals/:id
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthUser(req)
  if (!auth) return unauthorizedResponse()

  const { id } = await params

  const { error } = await supabaseAdmin
    .from('meal_logs')
    .delete()
    .eq('id', id)
    .eq('user_id', auth.user.id)

  if (error) {
    return NextResponse.json({ error: 'Failed to delete meal' }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
