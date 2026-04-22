// app/api/produtos/[id]/route.ts
// GET    /api/produtos/:id   → produto individual (público)
// PUT    /api/produtos/:id   → editar produto (admin)
// DELETE /api/produtos/:id   → desativar produto (admin)

import { NextRequest } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer, resOk, resErro, isAdmin } from '@/lib/supabase-server'

type Params = { params: { id: string } }

// ── GET ───────────────────────────────────────────────────────────────
export async function GET(_req: NextRequest, { params }: Params) {
  const supabase = createSupabaseAdmin()
  const { data, error } = await supabase
    .from('produtos')
    .select('*, categorias(id, nome, slug)')
    .eq('id', params.id)
    .single()

  if (error || !data) return resErro('Produto não encontrado', 404)
  return resOk(data)
}

// ── PUT ───────────────────────────────────────────────────────────────
export async function PUT(req: NextRequest, { params }: Params) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const body = await req.json()
  const supabase = createSupabaseAdmin()

  // Monta objeto apenas com campos enviados
  const atualizacao: Record<string, unknown> = {}
  if (body.nome !== undefined)         atualizacao.nome = body.nome.trim()
  if (body.descricao !== undefined)    atualizacao.descricao = body.descricao
  if (body.preco !== undefined)        atualizacao.preco = parseFloat(body.preco)
  if (body.categoria_id !== undefined) atualizacao.categoria_id = parseInt(body.categoria_id)
  if (body.emoji !== undefined)        atualizacao.emoji = body.emoji
  if (body.foto_url !== undefined)     atualizacao.foto_url = body.foto_url || null
  if (body.ativo !== undefined)        atualizacao.ativo = body.ativo
  if (body.estoque_min !== undefined)  atualizacao.estoque_min = parseInt(body.estoque_min)

  const { data, error } = await supabase
    .from('produtos')
    .update(atualizacao)
    .eq('id', params.id)
    .select('*, categorias(id, nome, slug)')
    .single()

  if (error) return resErro('Erro ao atualizar produto: ' + error.message, 500)
  return resOk(data)
}

// ── DELETE (desativa, não exclui) ────────────────────────────────────
export async function DELETE(_req: NextRequest, { params }: Params) {
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito', 403)

  const supabase = createSupabaseAdmin()
  const { error } = await supabase
    .from('produtos')
    .update({ ativo: false })
    .eq('id', params.id)

  if (error) return resErro('Erro ao remover produto: ' + error.message, 500)
  return resOk({ mensagem: 'Produto desativado com sucesso' })
}
