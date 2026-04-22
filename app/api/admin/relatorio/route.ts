// app/api/admin/relatorio/route.ts
// GET /api/admin/relatorio  → dados consolidados para o dashboard admin

import { NextRequest } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer, resOk, resErro, isAdmin } from '@/lib/supabase-server'

export async function GET(_req: NextRequest) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const supabase = createSupabaseAdmin()

  const [
    { data: pedidos },
    { data: produtos },
    { data: vendedores },
  ] = await Promise.all([
    supabase.from('pedidos').select('total, status, tipo_venda, comissao_valor, criado_em'),
    supabase.from('produtos').select('id, nome, estoque, estoque_min, ativo'),
    supabase.from('vendedores').select('id, nome'),
  ])

  const pedidosConfirmados = pedidos?.filter(p =>
    ['pago','enviado','concluido'].includes(p.status)) || []

  const relatorio = {
    receita_total:      pedidosConfirmados.reduce((s, p) => s + p.total, 0),
    total_pedidos:      pedidos?.length || 0,
    pedidos_pendentes:  pedidos?.filter(p => p.status === 'aguardando_pagamento').length || 0,
    produtos_ativos:    produtos?.filter(p => p.ativo).length || 0,
    estoque_baixo:      produtos?.filter(p => p.ativo && p.estoque <= p.estoque_min && p.estoque > 0).length || 0,
    estoque_zerado:     produtos?.filter(p => p.ativo && p.estoque === 0).length || 0,
    total_vendedores:   vendedores?.length || 0,

    // por canal
    por_canal: {
      online:      pedidosConfirmados.filter(p => p.tipo_venda === 'online').reduce((s, p) => s + p.total, 0),
      presencial:  pedidosConfirmados.filter(p => p.tipo_venda === 'presencial').reduce((s, p) => s + p.total, 0),
      vendedor:    pedidosConfirmados.filter(p => p.tipo_venda === 'vendedor').reduce((s, p) => s + p.total, 0),
    },

    // comissões totais pagas/a pagar
    total_comissoes: pedidosConfirmados.reduce((s, p) => s + (p.comissao_valor || 0), 0),
  }

  return resOk(relatorio)
}
