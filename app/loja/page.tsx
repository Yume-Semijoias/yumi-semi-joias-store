'use client'
// app/loja/page.tsx — Catálogo completo com filtros

import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import Header from '@/components/loja/Header'
import ProdutoCard from '@/components/loja/ProdutoCard'
import { createClient, Produto } from '@/lib/supabase'

const CATEGORIAS = [
  { slug: '',             nome: 'Todos' },
  { slug: 'aneis',       nome: 'Anéis' },
  { slug: 'colares',     nome: 'Colares' },
  { slug: 'brincos',     nome: 'Brincos' },
  { slug: 'pulseiras',   nome: 'Pulseiras' },
  { slug: 'tornozeleiras', nome: 'Tornozeleiras' },
]

function Catalogo() {
  const params   = useSearchParams()
  const router   = useRouter()
  const catParam = params.get('cat') || ''
  const busca    = params.get('q') || ''

  const [produtos, setProdutos]   = useState<Produto[]>([])
  const [loading, setLoading]     = useState(true)
  const [buscaInput, setBuscaInput] = useState(busca)

  useEffect(() => {
    const buscarProdutos = async () => {
      setLoading(true)
      const supabase = createClient()
      let query = supabase
        .from('produtos')
        .select('*, categorias(nome, slug)')
        .eq('ativo', true)
        .order('nome')

      if (catParam) {
        // busca ID da categoria pelo slug
        const { data: cat } = await supabase
          .from('categorias').select('id').eq('slug', catParam).single()
        if (cat) query = query.eq('categoria_id', cat.id)
      }
      if (busca) query = query.ilike('nome', `%${busca}%`)

      const { data } = await query
      setProdutos(data || [])
      setLoading(false)
    }
    buscarProdutos()
  }, [catParam, busca])

  function navegarFiltro(slug: string) {
    const p = new URLSearchParams()
    if (slug) p.set('cat', slug)
    if (busca) p.set('q', busca)
    router.push('/loja?' + p.toString())
  }

  function buscar(e: React.FormEvent) {
    e.preventDefault()
    const p = new URLSearchParams()
    if (catParam) p.set('cat', catParam)
    if (buscaInput) p.set('q', buscaInput)
    router.push('/loja?' + p.toString())
  }

  return (
    <>
      <Header />

      {/* Banner */}
      <div className="bg-ink2 text-center py-12 px-6 relative overflow-hidden">
        <span className="absolute inset-0 flex items-center justify-center font-serif text-[280px] text-rg opacity-[0.05] pointer-events-none select-none leading-none">夢</span>
        <div className="relative">
          <div className="text-rg text-[10px] tracking-[4px] uppercase mb-2">✦ &nbsp; Yume Semijoias</div>
          <h1 className="font-cinzel text-cream text-3xl tracking-widest">Catálogo</h1>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-12">
        {/* Busca */}
        <form onSubmit={buscar} className="flex gap-3 mb-10 max-w-md mx-auto">
          <input
            value={buscaInput}
            onChange={e => setBuscaInput(e.target.value)}
            placeholder="Buscar peça..."
            className="input-yume flex-1"
          />
          <button type="submit" className="btn-gold px-5">Buscar</button>
        </form>

        {/* Filtros */}
        <div className="flex flex-wrap gap-2 justify-center mb-10">
          {CATEGORIAS.map(c => (
            <button
              key={c.slug}
              onClick={() => navegarFiltro(c.slug)}
              className={`px-5 py-2 rounded-full text-xs tracking-widest uppercase transition-all border
                ${catParam === c.slug
                  ? 'bg-ink text-rg-light border-ink'
                  : 'bg-white text-muted border-border hover:border-rg hover:text-rg-dark'}`}
            >
              {c.nome}
            </button>
          ))}
        </div>

        {/* Grid */}
        {loading ? (
          <div className="text-center py-24 text-muted font-garamond italic text-lg">Carregando peças...</div>
        ) : produtos.length === 0 ? (
          <div className="text-center py-24 text-muted font-garamond italic text-lg">Nenhuma peça encontrada.</div>
        ) : (
          <>
            <p className="text-muted text-xs tracking-wider mb-6">{produtos.length} peça{produtos.length !== 1 ? 's' : ''} encontrada{produtos.length !== 1 ? 's' : ''}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
              {produtos.map(p => <ProdutoCard key={p.id} produto={p} />)}
            </div>
          </>
        )}
      </div>
    </>
  )
}

export default function PaginaCatalogo() {
  return <Suspense><Catalogo /></Suspense>
}
