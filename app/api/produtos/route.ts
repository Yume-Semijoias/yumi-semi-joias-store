// app/api/produtos/route.ts
// GET  /api/produtos          → lista produtos (público)
// POST /api/produtos          → cria produto (somente admin)

import { NextRequest } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer, resOk, resErro, isAdmin } from '@/lib/supabase-server'

// ── GET — listar produtos ─────────────────────────────────────────────
export async function GET(req: NextRequest) {
  const supabase = createSupabaseAdmin()
  const { searchParams } = new URL(req.url)

  const categoria = searchParams.get('categoria')  // slug da categoria
  const busca     = searchParams.get('busca')
  const todos     = searchParams.get('todos')      // admin: mostra inativos

  let query = supabase
    .from('produtos')
    .select('*, categorias(id, nome, slug)')
    .order('nome')

  if (!todos) query = query.eq('ativo', true)

  if (categoria) {
    const { data: cat } = await supabase
      .from('categorias').select('id').eq('slug', categoria).single()
    if (cat) query = query.eq('categoria_id', cat.id)
  }

  if (busca) query = query.ilike('nome', `%${busca}%`)

  const { data, error } = await query
  if (error) return resErro('Erro ao buscar produtos: ' + error.message, 500)

  return resOk(data)
}

// ── POST — criar produto (admin) ──────────────────────────────────────
export async function POST(req: NextRequest) {
  // Verificar autenticação
  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user) return resErro('Não autorizado', 401)
  if (!await isAdmin(user.id)) return resErro('Acesso restrito a administradores', 403)

  const body = await req.json()
  const { nome, descricao, preco, categoria_id, emoji, estoque, estoque_min, foto_url } = body

  // Validações
  if (!nome || nome.trim().length === 0) return resErro('Nome é obrigatório')
  if (!preco || isNaN(parseFloat(preco))) return resErro('Preço inválido')
  if (!categoria_id) return resErro('Categoria é obrigatória')
  if (estoque === undefined || isNaN(parseInt(estoque))) return resErro('Estoque inválido')

  const supabase = createSupabaseAdmin()
  const { data, error } = await supabase
    .from('produtos')
    .insert({
      nome: nome.trim(),
      descricao: descricao?.trim() || null,
      preco: parseFloat(preco),
      categoria_id: parseInt(categoria_id),
      emoji: emoji || '💍',
      estoque: parseInt(estoque),
      estoque_min: parseInt(estoque_min) || 3,
      foto_url: foto_url || null,
      ativo: true,
    })
    .select('*, categorias(id, nome, slug)')
    .single()

  if (error) return resErro('Erro ao criar produto: ' + error.message, 500)
  return resOk(data, 201)
}
