'use client'
// app/produto/[id]/page.tsx — Página individual do produto

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import Header from '@/components/loja/Header'
import { createClient, Produto, ItemCarrinho } from '@/lib/supabase'
import { formatarMoeda } from '@/lib/pix'
import { useFeatureFlags } from '@/lib/useFeatureFlags'

export default function PaginaProduto() {
  const params  = useParams()
  const router  = useRouter()
  const flags = useFeatureFlags()
  const [produto, setProduto] = useState<Produto | null>(null)
  const [qty, setQty]         = useState(1)
  const [msg, setMsg]         = useState('')

  useEffect(() => {
    createClient()
      .from('produtos')
      .select('*, categorias(nome,slug)')
      .eq('id', params.id)
      .eq('ativo', true)
      .single()
      .then(({ data }) => setProduto(data))
  }, [params.id])

  if (!produto) return (
    <>
      <Header />
      <div className="text-center py-40 text-muted font-garamond italic text-lg">Carregando...</div>
    </>
  )

  const esgotado = produto.estoque === 0
  const baixo    = produto.estoque > 0 && produto.estoque <= produto.estoque_min
  const commerceDisabled = flags.catalogo_somente || !flags.carrinho_ativo || !flags.checkout_ativo

  function adicionarCarrinho() {
    if (!produto || commerceDisabled) return
    const raw   = localStorage.getItem('yume_carrinho')
    const itens: ItemCarrinho[] = raw ? JSON.parse(raw) : []
    const idx   = itens.findIndex(i => i.produto.id === produto.id)
    if (idx >= 0) {
      itens[idx].quantidade = Math.min(itens[idx].quantidade + qty, produto.estoque)
    } else {
      itens.push({ produto, quantidade: qty })
    }
    localStorage.setItem('yume_carrinho', JSON.stringify(itens))
    window.dispatchEvent(new Event('yume_carrinho_atualizado'))
    setMsg('✓ Adicionado ao carrinho!')
    setTimeout(() => setMsg(''), 2000)
  }

  return (
    <>
      <Header />
      <div className="max-w-5xl mx-auto px-6 py-16">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-muted mb-10 tracking-wider">
          <Link href="/" className="hover:text-rg-dark transition-colors">Início</Link>
          <span>/</span>
          <Link href="/loja" className="hover:text-rg-dark transition-colors">Catálogo</Link>
          <span>/</span>
          {produto.categorias && (
            <>
              <Link href={`/loja?cat=${produto.categorias.slug}`} className="hover:text-rg-dark transition-colors capitalize">
                {produto.categorias.nome}
              </Link>
              <span>/</span>
            </>
          )}
          <span className="text-ink2">{produto.nome}</span>
        </div>

        <div className="grid md:grid-cols-2 gap-14">
          {/* Imagem */}
          <div className="relative bg-gradient-to-br from-cream2 to-rg-pale rounded-md aspect-square flex items-center justify-center overflow-hidden">
            {produto.foto_url
              ? <Image src={produto.foto_url} alt={produto.nome} fill className="object-cover" />
              : <span className="text-[100px]">{produto.emoji}</span>
            }
            <span className="absolute bottom-2 right-4 text-[100px] font-serif text-rg opacity-10 pointer-events-none select-none leading-none">夢</span>
            {esgotado && <span className="absolute top-4 left-4 badge-out">Esgotado</span>}
            {baixo    && <span className="absolute top-4 left-4 badge-low">Últimas unidades</span>}
          </div>

          {/* Detalhes */}
          <div className="flex flex-col justify-center">
            {produto.categorias && (
              <div className="text-[9px] tracking-[3px] uppercase text-rg mb-2">{produto.categorias.nome}</div>
            )}
            <h1 className="font-cinzel text-3xl text-ink2 mb-4 leading-tight tracking-wide">{produto.nome}</h1>

            {/* Preço */}
            <div className="font-cormorant text-4xl text-rg-dark font-semibold mb-6">
              {formatarMoeda(produto.preco)}
            </div>

            {/* Separador */}
            <div className="flex items-center gap-4 mb-6">
              <span className="w-full h-px bg-border" />
              <span className="text-rg opacity-40 text-sm shrink-0">夢</span>
              <span className="w-full h-px bg-border" />
            </div>

            <p className="font-garamond text-muted text-lg leading-relaxed mb-8">{produto.descricao}</p>

            {/* Quantidade */}
            {!esgotado && !commerceDisabled && (
              <div className="flex items-center gap-4 mb-6">
                <span className="label-yume mb-0">Quantidade</span>
                <div className="flex items-center border border-border rounded">
                  <button onClick={() => setQty(q => Math.max(1, q-1))}
                    className="w-9 h-9 flex items-center justify-center text-muted hover:text-ink transition-colors text-lg">−</button>
                  <span className="w-10 text-center text-sm">{qty}</span>
                  <button onClick={() => setQty(q => Math.min(produto.estoque, q+1))}
                    className="w-9 h-9 flex items-center justify-center text-muted hover:text-ink transition-colors text-lg">+</button>
                </div>
                <span className="text-xs text-muted">{produto.estoque} em estoque</span>
              </div>
            )}

            {/* Botão */}
            {commerceDisabled && flags.loaded && (
              <div className="bg-cream2 border border-border rounded-md p-5 mb-6">
                <p className="text-sm text-muted">Modo catálogo ativo. Compras e carrinho estão desativados.</p>
              </div>
            )}
            {msg ? (
              <div className="bg-emerald-50 text-emerald-700 text-sm py-3 px-5 rounded text-center mb-4">{msg}</div>
            ) : (
              !commerceDisabled && (
                <button onClick={adicionarCarrinho} disabled={esgotado}
                  className="btn-primary w-full py-4 text-sm mb-3 disabled:opacity-40 disabled:cursor-not-allowed">
                  {esgotado ? 'Produto Esgotado' : '+ Adicionar ao Carrinho'}
                </button>
              )
            )}

            {!commerceDisabled && (
              <Link href="/carrinho" className="btn-outline w-full py-3 text-center text-sm">
                Ver Carrinho
              </Link>
            )}

            {/* Garantias */}
            <div className="mt-8 pt-6 border-t border-border grid grid-cols-3 gap-4 text-center">
              {[
                { icon:'🏅', txt:'Ouro 18k' },
                { icon:'✅', txt:'Procedência' },
                { icon:'🔄', txt:'Troca grátis' },
              ].map(({icon,txt}) => (
                <div key={txt}>
                  <div className="text-xl mb-1">{icon}</div>
                  <div className="text-[10px] tracking-wider text-muted uppercase">{txt}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
