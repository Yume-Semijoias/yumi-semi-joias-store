// middleware.ts
// Roda antes de cada requisição — protege rotas privadas

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { createSupabaseAdmin } from '@/lib/supabase-server'
import { normalizeFlags, DEFAULT_FEATURE_FLAGS } from '@/lib/featureFlags'

async function carregarFlags() {
  try {
    const supabase = createSupabaseAdmin()
    const { data } = await supabase.from('configuracoes').select('chave, valor')
    return normalizeFlags(data || [])
  } catch (error) {
    return DEFAULT_FEATURE_FLAGS
  }
}

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request: { headers: request.headers } })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) { return request.cookies.get(name)?.value },
        set(name: string, value: string, options: any) {
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value, ...options })
        },
        remove(name: string, options: any) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  const flags = await carregarFlags()
  const catalogoSomente = flags.catalogo_somente
  const carrinhoAtivo = !catalogoSomente && flags.carrinho_ativo
  const checkoutAtivo = !catalogoSomente && flags.checkout_ativo
  const pedidosAtivos = !catalogoSomente && flags.pedidos_ativos
  const loginAtivo = !catalogoSomente && flags.login_ativo

  // Atualiza a sessão (renova token se necessário)
  const { data: { user } } = await supabase.auth.getUser()

  const path = request.nextUrl.pathname

  if (path.startsWith('/carrinho') && !carrinhoAtivo) {
    return NextResponse.redirect(new URL('/loja', request.url))
  }

  if (path.startsWith('/checkout') && !checkoutAtivo) {
    return NextResponse.redirect(new URL('/loja', request.url))
  }

  if (path.startsWith('/conta/pedidos') && !pedidosAtivos) {
    return NextResponse.redirect(new URL('/conta', request.url))
  }

  const nextUrl = request.nextUrl.searchParams.get('next')
  const isAdminLogin = path.startsWith('/conta/login') && nextUrl === '/admin'

  if ((path.startsWith('/conta/login') || path.startsWith('/conta/cadastro')) && !loginAtivo && !isAdminLogin) {
    return NextResponse.redirect(new URL('/', request.url))
  }

  // Rotas que exigem login
  const rotasProtegidas = ['/conta/pedidos', '/conta/perfil', '/checkout']
  if (rotasProtegidas.some(r => path.startsWith(r)) && !user) {
    return NextResponse.redirect(new URL(`/conta/login?next=${path}`, request.url))
  }

  // Rota admin — verificação mais robusta acontece dentro da página
  if (path.startsWith('/admin') && !user) {
    return NextResponse.redirect(new URL('/conta/login?next=/admin', request.url))
  }

  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
