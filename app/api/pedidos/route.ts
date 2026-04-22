// app/api/pedidos/route.ts
// GET  /api/pedidos  → lista pedidos (admin vê todos, cliente vê os próprios)
// POST /api/pedidos  → cria pedido (cliente logado)

import { NextRequest } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer, resOk, resErro, isAdmin } from '@/lib/supabase-server'
import { gerarPixCopiaCola } from '@/lib/pix'
import { v4 as uuidv4 } from 'uuid'

// ── GET ───────────────────────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)

  const supabase  = createSupabaseAdmin()
  const adminUser = await isAdmin(user.id)
  const { searchParams } = new URL(req.url)
  const status = searchParams.get('status')

  let query = supabase
    .from('pedidos')
    .select(`
      *,
      pedido_itens(id, nome, quantidade, preco, subtotal),
      vendedores(id, nome),
      perfis(id, nome, telefone)
    `)
    .order('criado_em', { ascending: false })

  // Admin vê todos; cliente vê apenas os próprios
  if (!adminUser) query = query.eq('cliente_id', user.id)
  if (status)     query = query.eq('status', status)

  const { data, error } = await query
  if (error) return resErro('Erro ao buscar pedidos: ' + error.message, 500)
  return resOk(data)
}

// ── POST — criar pedido ───────────────────────────────────────────────
export async function POST(req: NextRequest) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Faça login para finalizar o pedido', 401)

  const body = await req.json()
  const { itens, endereco_entrega, tipo_venda = 'online', vendedor_id } = body

  if (!itens || itens.length === 0) return resErro('O pedido precisa ter pelo menos 1 item')
  if (!endereco_entrega?.rua)       return resErro('Endereço de entrega é obrigatório')

  const supabase = createSupabaseAdmin()

  // ── Verificar estoque de cada item ──────────────────────────────────
  for (const item of itens) {
    const { data: produto } = await supabase
      .from('produtos')
      .select('id, nome, estoque, preco')
      .eq('id', item.produto_id)
      .eq('ativo', true)
      .single()

    if (!produto)                    return resErro(`Produto não encontrado: ${item.produto_id}`)
    if (produto.estoque < item.quantidade)
      return resErro(`Estoque insuficiente para "${produto.nome}". Disponível: ${produto.estoque}`)
  }

  // ── Calcular total ──────────────────────────────────────────────────
  let total = 0
  const itensFinal = []
  for (const item of itens) {
    const { data: produto } = await supabase
      .from('produtos').select('nome, preco').eq('id', item.produto_id).single()
    if (!produto) return resErro('Produto inválido')
    const subtotal = produto.preco * item.quantidade
    total += subtotal
    itensFinal.push({ produto_id: item.produto_id, nome: produto.nome, preco: produto.preco, quantidade: item.quantidade })
  }

  // ── Calcular comissão do vendedor ───────────────────────────────────
  let comissao_valor = 0
  if (vendedor_id) {
    const { data: v } = await supabase
      .from('vendedores').select('comissao').eq('id', vendedor_id).single()
    if (v) comissao_valor = total * (v.comissao / 100)
  }

  // ── Gerar código PIX ────────────────────────────────────────────────
  const txid = uuidv4().replace(/-/g, '').substring(0, 25)
  const pixCodigo = gerarPixCopiaCola({
    chave:    process.env.NEXT_PUBLIC_PIX_CHAVE!,
    nome:     process.env.NEXT_PUBLIC_PIX_NOME!,
    cidade:   process.env.NEXT_PUBLIC_PIX_CIDADE!,
    valor:    total,
    txid,
    descricao: 'Yume Semijoias',
  })

  // ── Criar pedido ────────────────────────────────────────────────────
  const { data: pedido, error: errPedido } = await supabase
    .from('pedidos')
    .insert({
      cliente_id:       user.id,
      tipo_venda,
      vendedor_id:      vendedor_id || null,
      status:           'aguardando_pagamento',
      total,
      comissao_valor,
      pix_chave:        pixCodigo,
      endereco_entrega,
    })
    .select()
    .single()

  if (errPedido) return resErro('Erro ao criar pedido: ' + errPedido.message, 500)

  // ── Inserir itens (o trigger do banco desconta o estoque automaticamente) ──
  const { error: errItens } = await supabase
    .from('pedido_itens')
    .insert(itensFinal.map(i => ({ ...i, pedido_id: pedido.id })))

  if (errItens) {
    // Rollback: cancela o pedido
    await supabase.from('pedidos').update({ status: 'cancelado' }).eq('id', pedido.id)
    return resErro('Erro ao registrar itens do pedido: ' + errItens.message, 500)
  }

  return resOk({
    pedido_id:  pedido.id,
    numero:     pedido.numero,
    total,
    pix_codigo: pixCodigo,
  }, 201)
}
