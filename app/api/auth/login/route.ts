// app/api/auth/login/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer } from '@/lib/supabase-server'

export async function POST(request: NextRequest) {
  const { email, password } = await request.json()

  const supabase = createSupabaseServer()
  const admin = createSupabaseAdmin()

  // Try to sign in
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (!error) {
    return NextResponse.json({ success: true })
  }

  // If email not confirmed, check if user is admin
  if (error.message.includes('Email not confirmed')) {
    // Get user by email via auth.users (service role)
    const { data: userData, error: userError } = await admin
      .from('auth.users')
      .select('id')
      .eq('email', email)
      .single()

    if (userError || !userData?.id) {
      return NextResponse.json({ error: 'E-mail ou senha incorretos.' }, { status: 401 })
    }

    const userId = userData.id

    // Check if user is admin in perfis table
    const { data: perfil, error: perfilError } = await supabase
      .from('perfis')
      .select('is_admin')
      .eq('id', userId)
      .single()

    if (perfilError || !perfil || !perfil.is_admin) {
      return NextResponse.json({ error: 'E-mail não confirmado. Verifique seu e-mail.' }, { status: 401 })
    }

    // User is admin, confirm the email
    const { error: confirmError } = await admin.auth.admin.updateUserById(userId, {
      email_confirm: true,
    })

    if (confirmError) {
      return NextResponse.json({ error: 'Erro ao confirmar e-mail.' }, { status: 500 })
    }

    // Now try to sign in again
    const { data: retryData, error: retryError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (retryError) {
      return NextResponse.json({ error: 'E-mail ou senha incorretos.' }, { status: 401 })
    }

    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'E-mail ou senha incorretos.' }, { status: 401 })
}