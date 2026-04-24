'use client'
// app/carrinho/page.tsx

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import Header from '@/components/loja/Header'
import { ItemCarrinho } from '@/lib/supabase'
import { formatarMoeda } from '@/lib/pix'
import { useFeatureFlags } from '@/lib/useFeatureFlags'

export default function Carrinho() {
  const flags = useFeatureFlags()
  const [itens, setItens] = useState<ItemCarrinho[]>([])

  const cartDisabled = flags.catalogo_somente || !flags.carrinho_ativo

  const carregar = () => {
    const raw = localStorage.getItem('yume_carrinho')
    setItens(raw ? JSON.parse(raw) : [])
  }

  useEffect(() => { carregar() }, [])

  const salvar = (novos: ItemCarrinho[]) => {
    localStorage.setItem('yume_carrinho', JSON.stringify(novos))
    window.dispatchEvent(new Event('yume_carrinho_atualizado'))
    setItens(novos)
  }

  const mudarQty = (id: string, delta: number) => {
    const novos = itens.map(i => {
      if (i.produto.id !== id) return i
      const nq = Math.max(1, Math.min(i.produto.estoque, i.quantidade + delta))
      return { ...i, quantidade: nq }
    })
    salvar(novos)
  }

  const remover = (id: string) => salvar(itens.filter(i => i.produto.id !== id))

  const total = itens.reduce((s, i) => s + i.produto.preco * i.quantidade, 0)

  if (cartDisabled) {
    return (
      <>
        <Header />
        <div className="max-w-4xl mx-auto px-6 py-24 text-center">
          <h1 className="font-cinzel text-2xl text-ink2 tracking-widest mb-6">Carrinho desativado</h1>
          <p className="text-muted mb-8">O modo catálogo está ativo, então o carrinho não está disponível.</p>
          <Link href="/loja" className="btn-primary">Ver Catálogo</Link>
        </div>
      </>
    )
  }

  return (
    <>
      <Header />
      <div className="max-w-4xl mx-auto px-6 py-16">
        <h1 className="font-cinzel text-2xl text-ink2 tracking-widest mb-10">Meu Carrinho</h1>

        {itens.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-5xl mb-5">🛍</div>
            <p className="font-garamond italic text-muted text-lg mb-6">Seu carrinho está vazio</p>
            <Link href="/loja" className="btn-primary">Ver Catálogo</Link>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-10">
            {/* Itens */}
            <div className="md:col-span-2 space-y-4">
              {itens.map(({ produto, quantidade }) => (
                <div key={produto.id} className="flex gap-4 bg-white border border-border rounded-md p-4">
                  {/* thumb */}
                  <div className="w-20 h-20 bg-gradient-to-br from-cream2 to-rg-pale rounded flex items-center justify-center shrink-0 overflow-hidden relative">
                    {produto.foto_url
                      ? <Image src={produto.foto_url} alt={produto.nome} fill className="object-cover" />
                      : <span className="text-3xl">{produto.emoji}</span>
                    }
                  </div>
                  {/* info */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-cinzel text-sm text-ink2 truncate">{produto.nome}</h3>
                    <div className="font-cormorant text-xl text-rg-dark">{formatarMoeda(produto.preco)}</div>
                    {/* qty */}
                    <div className="flex items-center gap-3 mt-2">
                      <div className="flex items-center border border-border rounded text-sm">
                        <button onClick={() => mudarQty(produto.id, -1)} className="w-7 h-7 flex items-center justify-center text-muted hover:text-ink">−</button>
                        <span className="w-8 text-center">{quantidade}</span>
                        <button onClick={() => mudarQty(produto.id, +1)} className="w-7 h-7 flex items-center justify-center text-muted hover:text-ink">+</button>
                      </div>
                      <button onClick={() => remover(produto.id)} className="text-xs text-muted hover:text-danger transition-colors">Remover</button>
                    </div>
                  </div>
                  <div className="font-cormorant text-xl text-rg-dark shrink-0 pt-1">
                    {formatarMoeda(produto.preco * quantidade)}
                  </div>
                </div>
              ))}
            </div>

            {/* Resumo */}
            <div className="bg-white border border-border rounded-md p-6 h-fit">
              <h2 className="font-cinzel text-sm tracking-widest mb-5">Resumo</h2>
              <div className="space-y-2 mb-5 text-sm text-muted">
                {itens.map(i => (
                  <div key={i.produto.id} className="flex justify-between">
                    <span className="truncate mr-2">{i.quantidade}x {i.produto.nome}</span>
                    <span className="shrink-0">{formatarMoeda(i.produto.preco * i.quantidade)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-border pt-4 flex justify-between items-center mb-6">
                <span className="text-xs uppercase tracking-widest text-muted">Total</span>
                <span className="font-cormorant text-2xl text-rg-dark">{formatarMoeda(total)}</span>
              </div>
              <Link href="/checkout" className="btn-primary w-full text-center block py-3.5 text-sm">
                ✦ &nbsp; Finalizar Pedido
              </Link>
              <Link href="/loja" className="block text-center text-xs text-muted mt-3 hover:text-rg-dark transition-colors tracking-wider">
                Continuar comprando
              </Link>
            </div>
          </div>
        )}
      </div>
    </>
  )
}
