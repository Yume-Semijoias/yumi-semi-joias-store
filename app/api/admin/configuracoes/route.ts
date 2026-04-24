import { NextRequest } from 'next/server'
import { createSupabaseAdmin, createSupabaseServer, isAdmin, resOk, resErro } from '@/lib/supabase-server'

export async function GET() {
  const supabase = createSupabaseAdmin()
  const { data, error } = await supabase.from('configuracoes').select('chave, valor')
  if (error) return resErro(error.message, 500)
  return resOk(data)
}

export async function PATCH(request: NextRequest) {
  const body = await request.json()
  const { chave, valor } = body

  if (!chave || typeof valor !== 'boolean') {
    return resErro('Entrada inválida', 400)
  }

  const supabaseAuth = createSupabaseServer()
  const { data: { user } } = await supabaseAuth.auth.getUser()
  if (!user || !(await isAdmin(user.id))) {
    return resErro('Acesso restrito', 403)
  }

  const supabase = createSupabaseAdmin()
  const { error } = await supabase.from('configuracoes').upsert({ chave, valor })
  if (error) return resErro(error.message, 500)
  return resOk({ chave, valor })
}
