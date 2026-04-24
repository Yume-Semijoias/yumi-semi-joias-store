export const dynamic = 'force-dynamic'

// app/page.tsx — Página inicial da Yume

import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import Header from '@/components/loja/Header'
import ProdutoCard from '@/components/loja/ProdutoCard'

export const revalidate = 60 // revalida a cada 60 segundos

async function getProdutosDestaque() {
  const supabase = createClient()
  const { data } = await supabase
    .from('produtos')
    .select('*, categorias(nome, slug)')
    .eq('ativo', true)
    .gt('estoque', 0)
    .limit(6)
    .order('criado_em', { ascending: false })
  return data || []
}

export default async function Home() {
  const produtos = await getProdutosDestaque()

  return (
    <>
      <Header />

      {/* ── HERO ── */}
      <section className="relative bg-ink min-h-[580px] flex items-center justify-center text-center overflow-hidden px-6 py-24">
        {/* Kanji decorativo */}
        <span className="absolute inset-0 flex items-center justify-center font-serif text-[420px] text-rg opacity-[0.055] pointer-events-none select-none leading-none">夢</span>
        {/* Círculos */}
        <div className="absolute w-[520px] h-[520px] rounded-full border border-rg/10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
        <div className="absolute w-[370px] h-[370px] rounded-full border border-rg/7  top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />

        <div className="relative z-10 max-w-2xl">
          <div className="flex items-center justify-center gap-4 mb-5">
            <span className="w-10 h-px bg-rg/50" />
            <span className="text-rg text-[10px] tracking-[4px] uppercase">Yume Semijoias</span>
            <span className="w-10 h-px bg-rg/50" />
          </div>
          <h1 className="font-cinzel text-cream text-5xl md:text-6xl font-normal leading-tight mb-4 tracking-wide">
            Toda mulher merece<br/>
            <em className="font-garamond text-rg-light not-italic">se sentir incrível</em>
          </h1>
          <p className="font-garamond italic text-cream/55 text-lg mb-10 leading-relaxed">
            Peças que traduzem sonhos em beleza,<br/>pensadas para o seu dia a dia.
          </p>
          <Link href="/loja"
            className="inline-flex items-center gap-3 border border-rg text-rg-light text-[11px] tracking-[3px] uppercase px-10 py-4 hover:bg-rg hover:text-white transition-all duration-300">
            ✦ &nbsp; Ver Coleção &nbsp; ✦
          </Link>
        </div>
      </section>

      {/* ── BRAND STRIP ── */}
      <section className="bg-ink2 py-14 px-6 text-center relative overflow-hidden">
        <span className="absolute inset-0 flex items-center justify-center font-serif text-[320px] text-rg opacity-[0.045] pointer-events-none select-none leading-none">夢</span>
        <blockquote className="relative font-garamond italic text-cream text-xl md:text-2xl max-w-xl mx-auto leading-relaxed mb-3">
          "Yume nasceu da ideia de que toda mulher merece se sentir incrível no dia a dia."
        </blockquote>
        <cite className="text-rg text-[10px] tracking-[3px] uppercase not-italic">✦ &nbsp; Yume Semijoias &nbsp; ✦</cite>
      </section>

      {/* ── DESTAQUES ── */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <div className="text-rg text-[10px] tracking-[4px] uppercase mb-3">✦ &nbsp; Nova Coleção &nbsp; ✦</div>
          <h2 className="font-cinzel text-3xl text-ink2 tracking-wide mb-3">Destaques</h2>
          <div className="flex items-center justify-center gap-4 mb-3">
            <span className="w-20 h-px bg-border" />
            <span className="text-rg opacity-60 text-sm">夢</span>
            <span className="w-20 h-px bg-border" />
          </div>
          <p className="font-garamond italic text-muted">Semijoias com alma, feitas para durar e encantar</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {produtos.map(p => <ProdutoCard key={p.id} produto={p} />)}
        </div>

        <div className="text-center mt-12">
          <Link href="/loja" className="btn-outline">Ver catálogo completo</Link>
        </div>
      </section>

      {/* ── GARANTIAS ── */}
      <section className="bg-cream2 py-16 px-6">
        <div className="max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
          {[
            { icon: '🏅', titulo: 'Qualidade Garantida', texto: 'Todas as peças são banhadas a ouro 18k e passam por rigoroso controle de qualidade.' },
            { icon: '✅', titulo: 'Procedência Certificada', texto: 'Trabalhamos apenas com fornecedores homologados e matéria-prima de origem segura.' },
            { icon: '🔄', titulo: 'Troca Facilitada', texto: 'Não ficou como esperado? Troca grátis em até 7 dias após o recebimento.' },
          ].map(({ icon, titulo, texto }) => (
            <div key={titulo}>
              <div className="text-3xl mb-3">{icon}</div>
              <h3 className="font-cinzel text-sm tracking-wider text-ink2 mb-2">{titulo}</h3>
              <p className="font-garamond text-muted text-sm leading-relaxed">{texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="bg-ink text-center py-10 px-6">
        <div className="flex items-center justify-center gap-3 mb-3">
          <span className="text-rg opacity-40 font-serif text-xl">夢</span>
          <span className="font-cinzel text-rg-light tracking-widest text-sm">YUME</span>
          <span className="font-garamond italic text-muted text-sm">Semijoias</span>
        </div>
        <p className="text-muted text-xs tracking-wider">
          © {new Date().getFullYear()} Yume Semijoias · Todos os direitos reservados
        </p>
        <div className="flex justify-center gap-6 mt-4">
          <Link href="/loja" className="text-muted hover:text-rg-light text-xs tracking-wider transition-colors">Catálogo</Link>
          <Link href="/conta/login" className="text-muted hover:text-rg-light text-xs tracking-wider transition-colors">Minha Conta</Link>
          <Link href="/conta/pedidos" className="text-muted hover:text-rg-light text-xs tracking-wider transition-colors">Meus Pedidos</Link>
        </div>
      </footer>
    </>
  )
}
