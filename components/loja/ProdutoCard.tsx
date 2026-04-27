'use client'
// components/loja/ProdutoCard.tsx

import Link from 'next/link'
import Image from 'next/image'
import { Produto } from '@/lib/supabase'
import { formatarMoeda } from '@/lib/pix'
import { useFeatureFlags } from '@/lib/useFeatureFlags'

export default function ProdutoCard({ produto }: { produto: Produto }) {
  const flags = useFeatureFlags()
  const esgotado = produto.estoque === 0
  const baixo    = produto.estoque > 0 && produto.estoque <= produto.estoque_min
  const disableCommerce = flags.catalogo_somente || !flags.carrinho_ativo

  function adicionarCarrinho(e: React.MouseEvent) {
    e.preventDefault()
    if (esgotado || disableCommerce) return
    e.preventDefault()
    if (esgotado) return
    const raw   = localStorage.getItem('yume_carrinho')
    const itens = raw ? JSON.parse(raw) : []
    const idx   = itens.findIndex((i: { produto: { id: string } }) => i.produto.id === produto.id)
    if (idx >= 0) {
      if (itens[idx].quantidade < produto.estoque) itens[idx].quantidade++
    } else {
      itens.push({ produto, quantidade: 1 })
    }
    localStorage.setItem('yume_carrinho', JSON.stringify(itens))
    window.dispatchEvent(new Event('yume_carrinho_atualizado'))
    // feedback visual rápido
    const btn = e.currentTarget as HTMLButtonElement
    btn.textContent = '✓ Adicionado'
    setTimeout(() => { btn.textContent = '+ Adicionar' }, 1200)
  }

  return (
    <Link href={`/produto/${produto.id}`} className="card-yume group block">
      {/* Imagem */}
      <div className="relative h-60 bg-gradient-to-br from-cream2 to-rg-pale flex items-center justify-center overflow-hidden">
        {produto.foto_url ? (
          <Image src={produto.foto_url} alt={produto.nome} fill className="object-cover" />
        ) : (
          <span className="text-6xl">{produto.emoji}</span>
        )}
        {/* marca d'água kanji */}
        <span className="absolute bottom-0 right-2 text-7xl font-serif text-rg opacity-10 pointer-events-none select-none leading-none">夢</span>
        {/* badge estoque */}
        {esgotado && <span className="absolute top-3 left-3 badge-out">Esgotado</span>}
        {baixo    && <span className="absolute top-3 left-3 badge-low">Últimas unidades</span>}
      </div>

      {/* Info */}
      <div className="p-5">
        <div className="text-[9px] tracking-widest uppercase text-rg mb-1">
          {produto.categorias?.nome || ''}
        </div>
        <h3 className="font-cinzel text-base text-ink2 mb-2 leading-tight">{produto.nome}</h3>
        <p className="font-garamond text-sm text-muted mb-4 line-clamp-2">{produto.descricao}</p>
        <div className="flex items-center justify-between">
          <span className="font-cormorant text-2xl text-rg-dark font-semibold">
            {formatarMoeda(produto.preco)}
          </span>
          {!disableCommerce && (
            <button
              onClick={adicionarCarrinho}
              disabled={esgotado}
              className="btn-primary text-[10px] py-2 px-4 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {esgotado ? 'Esgotado' : '+ Adicionar'}
            </button>
          )}
        </div>
      </div>
    </Link>
  )
}
