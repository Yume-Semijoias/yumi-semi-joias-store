// lib/supabase.ts
// Cliente Supabase para uso no lado do cliente (browser)

import { createBrowserClient } from '@supabase/ssr'

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

  if (!url || !key) {
    throw new Error('Your project\'s URL and Key are required to create a Supabase client!\n\nCheck your Supabase project\'s API settings to find these values\n\nhttps://supabase.com/dashboard/project/_/settings/api')
  }

  return createBrowserClient(url, key)
}

// Tipos principais do banco
export type Produto = {
  id: string
  nome: string
  descricao: string
  preco: number
  categoria_id: number
  emoji: string
  foto_url: string | null
  estoque: number
  estoque_min: number
  ativo: boolean
  criado_em: string
  categorias?: { nome: string; slug: string }
}

export type Pedido = {
  id: string
  numero: number
  cliente_id: string | null
  cliente_nome: string | null
  tipo_venda: 'online' | 'presencial' | 'vendedor'
  vendedor_id: string | null
  status: 'pendente' | 'aguardando_pagamento' | 'pago' | 'enviado' | 'concluido' | 'cancelado'
  total: number
  comissao_valor: number
  pix_chave: string | null
  endereco_entrega: EnderecoEntrega | null
  criado_em: string
  pedido_itens?: PedidoItem[]
  vendedores?: { nome: string }
  perfis?: { nome: string }
}

export type PedidoItem = {
  id: string
  pedido_id: string
  produto_id: string
  nome: string
  preco: number
  quantidade: number
  subtotal: number
}

export type Vendedor = {
  id: string
  nome: string
  telefone: string | null
  comissao: number
  ativo: boolean
  observacao: string | null
  criado_em: string
}

export type Perfil = {
  id: string
  nome: string
  telefone: string | null
  cpf: string | null
  endereco: EnderecoEntrega | null
  is_admin: boolean
}

export type EnderecoEntrega = {
  rua: string
  numero: string
  bairro: string
  cidade: string
  estado: string
  cep: string
}

export type ItemCarrinho = {
  produto: Produto
  quantidade: number
}
