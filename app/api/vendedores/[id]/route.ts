// app/api/vendedores/[id]/route.ts
// PUT    /api/vendedores/:id  → editar vendedor (admin)
// DELETE /api/vendedores/:id  → desativar vendedor (admin)

import { NextRequest } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer, resOk, resErro, isAdmin } from '@/lib/supabase-server'

type Params = { params: { id: string } }

export async function PUT(req: NextRequest, { params }: Params) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const { nome, telefone, comissao, area } = await req.json()
  const supabase = createSupabaseAdmin()

  const atualizacao: Record<string, unknown> = {}
  if (nome)      atualizacao.nome = nome.trim()
  if (telefone)  atualizacao.telefone = telefone
  if (comissao)  atualizacao.comissao = parseFloat(comissao)
  if (area)      atualizacao.area = area

  const { data, error } = await supabase
    .from('vendedores').update(atualizacao).eq('id', params.id).select().single()

  if (error) return resErro('Erro ao atualizar vendedor: ' + error.message, 500)
  return resOk(data)
}

export async function DELETE(_req: NextRequest, { params }: Params) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const supabase = createSupabaseAdmin()
  const { error } = await supabase
    .from('vendedores').update({ ativo: false }).eq('id', params.id)

  if (error) return resErro('Erro ao remover vendedor', 500)
  return resOk({ mensagem: 'Vendedor desativado' })
}
