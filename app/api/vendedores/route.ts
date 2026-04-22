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

  // Busca vendedores + total de vendas confirmadas
  const { data: vendedores, error } = await supabase
    .from('vendedores').select('*').order('nome')
  if (error) return resErro('Erro ao buscar vendedores', 500)

  // Adiciona total de vendas por vendedor
  const resultado = await Promise.all(vendedores.map(async v => {
    const { data: pedidos } = await supabase
      .from('pedidos')
      .select('total, comissao_valor')
      .eq('vendedor_id', v.id)
      .in('status', ['pago','enviado','concluido'])
    const totalVendas     = pedidos?.reduce((s, p) => s + p.total, 0) || 0
    const totalComissao   = pedidos?.reduce((s, p) => s + p.comissao_valor, 0) || 0
    return { ...v, total_vendas: totalVendas, total_comissao: totalComissao }
  }))

  return resOk(resultado)
}

export async function POST(req: NextRequest) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const { nome, telefone, comissao, area } = await req.json()
  if (!nome?.trim())                        return resErro('Nome é obrigatório')
  if (!comissao || isNaN(parseFloat(comissao))) return resErro('Comissão inválida')

  const supabase = createSupabaseAdmin()
  const { data, error } = await supabase
    .from('vendedores')
    .insert({ nome: nome.trim(), telefone, comissao: parseFloat(comissao), area })
    .select().single()

  if (error) return resErro('Erro ao criar vendedor: ' + error.message, 500)
  return resOk(data, 201)
}
