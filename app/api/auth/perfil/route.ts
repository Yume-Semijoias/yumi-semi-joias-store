// app/api/auth/perfil/route.ts
// GET   /api/auth/perfil  → retorna perfil do usuário logado
// PUT   /api/auth/perfil  → atualiza perfil do usuário logado

import { NextRequest } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer, resOk, resErro } from '@/lib/supabase-server'

export async function GET() {
  const supabase = createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)

  const supabaseAdmin = createSupabaseAdmin()
  const { data, error } = await supabaseAdmin
    .from('perfis')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) return resErro('Perfil não encontrado', 404)
  return resOk({ ...data, email: user.email })
}

export async function PUT(req: NextRequest) {
  const supabase = createSupabaseServer()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)

  const { nome, telefone, cpf, endereco } = await req.json()

  const supabaseAdmin = createSupabaseAdmin()
  const { data, error } = await supabaseAdmin
    .from('perfis')
    .update({ nome, telefone, cpf, endereco })
    .eq('id', user.id)
    .select()
    .single()

  if (error) return resErro('Erro ao atualizar perfil: ' + error.message, 500)
  return resOk(data)
}
