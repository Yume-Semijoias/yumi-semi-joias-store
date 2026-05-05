// app/api/vendedores/route.ts
// GET  /api/vendedores  → lista vendedores (admin)
// POST /api/vendedores  → cria vendedor (admin)

import { NextRequest } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer, resOk, resErro, isAdmin } from '@/lib/supabase-server'

export async function GET(req: NextRequest) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const supabase = createSupabaseAdmin()

  const { data: vendedores, error } = await supabase
    .from('vendedores').select('*').order('nome')
  if (error) return resErro('Erro ao buscar vendedores', 500)

  return resOk(vendedores)
}

export async function POST(req: NextRequest) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const { nome, telefone, observacao, comissao, ativo } = await req.json()
  if (!nome?.trim()) return resErro('Nome é obrigatório')
  const comissaoValor = parseFloat(comissao)
  if (Number.isNaN(comissaoValor) || comissaoValor < 0) return resErro('Comissão inválida')

  const supabase = createSupabaseAdmin()
  const { data, error } = await supabase
    .from('vendedores')
    .insert({ nome: nome.trim(), telefone, observacao, comissao: comissaoValor, ativo: ativo !== false })
    .select().single()

  if (error) return resErro('Erro ao criar vendedor: ' + error.message, 500)
  return resOk(data, 201)
}
