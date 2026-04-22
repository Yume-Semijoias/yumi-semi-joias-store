// app/api/pedidos/[id]/route.ts
// GET   /api/pedidos/:id   → detalhes do pedido
// PATCH /api/pedidos/:id   → atualizar status (admin)

import { NextRequest } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer, resOk, resErro, isAdmin } from '@/lib/supabase-server'

type Params = { params: { id: string } }

const STATUS_VALIDOS = ['pendente','aguardando_pagamento','pago','enviado','concluido','cancelado']

// ── GET ───────────────────────────────────────────────────────────────
export async function GET(req: NextRequest, { params }: Params) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)

  const supabase  = createSupabaseAdmin()
  const adminUser = await isAdmin(user.id)

  const { data, error } = await supabase
    .from('pedidos')
    .select(`
      *,
      pedido_itens(id, nome, quantidade, preco, subtotal),
      vendedores(id, nome, comissao),
      perfis(id, nome, telefone)
    `)
    .eq('id', params.id)
    .single()

  if (error || !data) return resErro('Pedido não encontrado', 404)

  // Cliente só pode ver o próprio pedido
  if (!adminUser && data.cliente_id !== user.id)
    return resErro('Acesso negado', 403)

  return resOk(data)
}

// ── PATCH — atualizar status ──────────────────────────────────────────
export async function PATCH(req: NextRequest, { params }: Params) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const { status, observacoes } = await req.json()

  if (!status || !STATUS_VALIDOS.includes(status))
    return resErro(`Status inválido. Opções: ${STATUS_VALIDOS.join(', ')}`)

  const supabase = createSupabaseAdmin()

  const atualizacao: Record<string, string> = { status }
  if (observacoes) atualizacao.observacoes = observacoes

  const { data, error } = await supabase
    .from('pedidos')
    .update(atualizacao)
    .eq('id', params.id)
    .select()
    .single()

  if (error) return resErro('Erro ao atualizar pedido: ' + error.message, 500)
  return resOk(data)
}
