// app/api/estoque/route.ts
// GET   /api/estoque          → lista estoque de todos os produtos (admin)
// PATCH /api/estoque          → ajusta estoque de um produto (admin)

import { NextRequest } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer, resOk, resErro, isAdmin } from '@/lib/supabase-server'

// ── GET — listar estoque ──────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const supabase = createSupabaseAdmin()
  const { data, error } = await supabase
    .from('produtos')
    .select('id, nome, emoji, estoque, estoque_min, ativo, categorias(nome)')
    .eq('ativo', true)
    .order('nome')

  if (error) return resErro('Erro ao buscar estoque: ' + error.message, 500)
  return resOk(data)
}

// ── PATCH — ajustar estoque ───────────────────────────────────────────
export async function PATCH(req: NextRequest) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const { produto_id, quantidade, motivo } = await req.json()

  if (!produto_id)             return resErro('produto_id é obrigatório')
  if (quantidade === undefined) return resErro('quantidade é obrigatória')
  if (quantidade < 0)          return resErro('Quantidade não pode ser negativa')

  const supabase = createSupabaseAdmin()

  // Busca estoque atual para registrar no histórico
  const { data: produto } = await supabase
    .from('produtos').select('estoque').eq('id', produto_id).single()

  if (!produto) return resErro('Produto não encontrado', 404)

  // Atualiza estoque
  const { data, error } = await supabase
    .from('produtos')
    .update({ estoque: quantidade })
    .eq('id', produto_id)
    .select('id, nome, estoque, estoque_min')
    .single()

  if (error) return resErro('Erro ao atualizar estoque: ' + error.message, 500)

  // Registra no histórico
  await supabase.from('estoque_historico').insert({
    produto_id,
    quantidade_anterior: produto.estoque,
    quantidade_nova: quantidade,
    motivo: motivo || 'ajuste manual',
  })

  return resOk(data)
}
