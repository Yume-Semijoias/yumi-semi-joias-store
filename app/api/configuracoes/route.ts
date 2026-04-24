import { createSupabaseAdmin, resOk, resErro } from '@/lib/supabase-server'

export async function GET() {
  const supabase = createSupabaseAdmin()
  const { data, error } = await supabase.from('configuracoes').select('chave, valor')
  if (error) return resErro(error.message, 500)
  return resOk(data)
}
