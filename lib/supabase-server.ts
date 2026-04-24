// lib/supabase-server.ts
// Cliente Supabase para uso no servidor (API Routes, Server Components)
// Lê o cookie de sessão do usuário logado

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { NextRequest, NextResponse } from 'next/server'
import { createClient as createServiceClient } from '@supabase/supabase-js'

// ── Cliente para Server Components e API Routes ──────────────────────
export function createSupabaseServer() {
  const cookieStore = cookies()
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return cookieStore.get(name)?.value },
        set(name: string, value: string, options: any) {
          try { cookieStore.set({ name, value, ...options }) } catch {}
        },
        remove(name: string, options: any) {
          try { cookieStore.set({ name, value: '', ...options }) } catch {}
        },
      },
    }
  )
}

// ── Cliente Admin (service role) — ignora RLS para operações admin ───
// NUNCA exponha a SERVICE_ROLE_KEY no frontend
export function createSupabaseAdmin() {
  return createServiceClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!   // chave secreta — só no servidor
  )
}

// ── Helpers de resposta ───────────────────────────────────────────────
export function resOk(data: unknown, status = 200) {
  return NextResponse.json({ ok: true, data }, { status })
}

export function resErro(mensagem: string, status = 400) {
  return NextResponse.json({ ok: false, erro: mensagem }, { status })
}

// ── Verificar usuário logado ──────────────────────────────────────────
export async function getUsuarioLogado(req: NextRequest) {
  const supabase = createSupabaseServer()
  const { data: { user }, error } = await supabase.auth.getUser()
  if (error || !user) return null
  return user
}

// ── Verificar se é admin ──────────────────────────────────────────────
export async function isAdmin(userId: string): Promise<boolean> {
  const supabase = createSupabaseAdmin()
  const { data } = await supabase
    .from('perfis')
    .select('is_admin')
    .eq('id', userId)
    .single()
  return data?.is_admin === true
}
