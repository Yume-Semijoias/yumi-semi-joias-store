// middleware.ts
// Roda antes de cada requisição — protege rotas privadas

import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request: { headers: request.headers } })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name) { return request.cookies.get(name)?.value },
        set(name, value, options) {
          request.cookies.set({ name, value, ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value, ...options })
        },
        remove(name, options) {
          request.cookies.set({ name, value: '', ...options })
          response = NextResponse.next({ request: { headers: request.headers } })
          response.cookies.set({ name, value: '', ...options })
        },
      },
    }
  )

  // Atualiza a sessão (renova token se necessário)
  const { data: { user } } = await supabase.auth.getUser()

  const path = request.nextUrl.pathname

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
