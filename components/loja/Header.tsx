'use client'
// components/loja/Header.tsx

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { useFeatureFlags } from '@/lib/useFeatureFlags'

export default function Header() {
  const flags = useFeatureFlags()
  const [cartCount, setCartCount] = useState(0)
  const [usuario, setUsuario] = useState<{ nome: string } | null>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    // Carrega itens do carrinho do localStorage
    const atualizar = () => {
      const raw = localStorage.getItem('yume_carrinho')
      if (raw) {
        const itens = JSON.parse(raw)
        setCartCount(itens.reduce((s: number, i: { quantidade: number }) => s + i.quantidade, 0))
      } else {
        setCartCount(0)
      }
    }
    atualizar()
    window.addEventListener('yume_carrinho_atualizado', atualizar)
    return () => window.removeEventListener('yume_carrinho_atualizado', atualizar)
  }, [])

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (data.user) {
        supabase.from('perfis').select('nome').eq('id', data.user.id).single()
          .then(({ data: p }) => p && setUsuario({ nome: p.nome || 'Conta' }))
      }
    })
  }, [])

  const showCart = !flags.catalogo_somente && flags.carrinho_ativo
  const showLogin = !flags.catalogo_somente && flags.login_ativo
  const showPedidos = !flags.catalogo_somente && flags.pedidos_ativos

  return (
    <header className="bg-parchment/95 backdrop-blur border-b border-border sticky top-0 z-50 shadow-sm">
      {/* Topbar */}
      <div className="bg-ink text-rg-light text-center py-1.5 text-xs tracking-widest">
        ✦ &nbsp; Semijoias banhadas a ouro 18k &nbsp;·&nbsp; Frete grátis acima de R$&nbsp;299 &nbsp; ✦
      </div>

      {/* Barra principal */}
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">

        {/* Logo */}
        <Link href="/" className="flex items-center gap-3">
          <span className="text-rg opacity-50 text-2xl font-serif">夢</span>
          <div>
            <div className="font-cinzel text-lg tracking-widest text-rg-dark uppercase leading-none">Yume</div>
            <div className="font-garamond italic text-xs tracking-widest text-muted leading-none mt-0.5">Semijoias</div>
          </div>
        </Link>

        {/* Nav desktop */}
        <nav className="hidden md:flex items-center gap-2">
          <Link href="/loja" className="text-xs tracking-widest uppercase text-muted hover:text-rg-dark px-3 py-2 transition-colors">Catálogo</Link>
          <Link href="/loja?cat=aneis" className="text-xs tracking-widest uppercase text-muted hover:text-rg-dark px-3 py-2 transition-colors">Anéis</Link>
          <Link href="/loja?cat=colares" className="text-xs tracking-widest uppercase text-muted hover:text-rg-dark px-3 py-2 transition-colors">Colares</Link>
          <Link href="/loja?cat=brincos" className="text-xs tracking-widest uppercase text-muted hover:text-rg-dark px-3 py-2 transition-colors">Brincos</Link>
        </nav>

        {/* Ações */}
        <div className="flex items-center gap-3">
          {usuario ? (
            <div className="relative">
              <button onClick={() => setMenuOpen(!menuOpen)}
                className="text-xs tracking-wider text-muted hover:text-rg-dark flex items-center gap-1 transition-colors">
                👤 {usuario.nome.split(' ')[0]}
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-full mt-2 bg-white border border-border rounded shadow-lg w-40 py-1 z-50">
                  {showPedidos && <Link href="/conta/pedidos" className="block px-4 py-2 text-sm text-ink hover:bg-cream">Meus Pedidos</Link>}
                  <Link href="/conta" className="block px-4 py-2 text-sm text-ink hover:bg-cream">Meu Perfil</Link>
                  <Link href="/admin" className="block px-4 py-2 text-sm text-rg-dark hover:bg-cream border-t border-border">Painel Admin</Link>
                  <button onClick={async () => { await createClient().auth.signOut(); window.location.href = '/' }}
                    className="block w-full text-left px-4 py-2 text-sm text-muted hover:bg-cream border-t border-border">
                    Sair
                  </button>
                </div>
              )}
            </div>
          ) : (
            showLogin ? (
              <Link href="/conta/login" className="text-xs tracking-wider uppercase text-muted hover:text-rg-dark transition-colors">
                Entrar
              </Link>
            ) : null
          )}

          {showCart && (
            <Link href="/carrinho" className="bg-ink text-rg-light flex items-center gap-2 px-4 py-2 rounded-sm text-xs tracking-wider hover:bg-rg-dark transition-colors">
              🛍 <span className="bg-rg text-white rounded-full w-4 h-4 flex items-center justify-center text-[10px] font-bold">{cartCount}</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
