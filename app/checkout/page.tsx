'use client'

export const dynamic = 'force-dynamic'

// app/checkout/page.tsx

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/loja/Header'
import { createClient, ItemCarrinho, EnderecoEntrega } from '@/lib/supabase'
import { gerarPixCopiaCola, formatarMoeda } from '@/lib/pix'
import { v4 as uuidv4 } from 'uuid'
import { useFeatureFlags } from '@/lib/useFeatureFlags'

type Etapa = 'endereco' | 'revisao' | 'pagamento'

export default function Checkout() {
  const flags = useFeatureFlags()
  const router = useRouter()
  const [etapa, setEtapa]   = useState<Etapa>('endereco')
  const [itens, setItens]   = useState<ItemCarrinho[]>([])
  const [userId, setUserId] = useState<string | null>(null)
  const [pedidoId, setPedidoId] = useState<string | null>(null)
  const [pixCode, setPixCode]   = useState('')
  const [loading, setLoading]   = useState(false)

  const [end, setEnd] = useState<EnderecoEntrega>({
    rua: '', numero: '', bairro: '', cidade: '', estado: '', cep: ''
  })

  useEffect(() => {
    const raw = localStorage.getItem('yume_carrinho')
    setItens(raw ? JSON.parse(raw) : [])
    createClient().auth.getUser().then(({ data }) => setUserId(data.user?.id || null))
  }, [])

  const checkoutDisabled = flags.catalogo_somente || !flags.checkout_ativo
  const total = itens.reduce((s, i) => s + i.produto.preco * i.quantidade, 0)

  if (checkoutDisabled) {
    return (
      <>
        <Header />
        <div className="max-w-xl mx-auto px-6 py-24 text-center">
          <h1 className="font-cinzel text-2xl text-ink2 tracking-widest mb-6">Checkout desativado</h1>
          <p className="text-muted mb-8">O modo catálogo está ativo, então finalizar pedido não está disponível.</p>
          <a href="/loja" className="btn-primary">Voltar ao catálogo</a>
        </div>
      </>
    )
  }

  async function finalizarPedido() {
    if (!userId) { router.push('/conta/login?next=/checkout'); return }
    setLoading(true)
    const supabase = createClient()
    const txid = uuidv4().replace(/-/g, '').substring(0, 25)

    const pix = gerarPixCopiaCola({
      chave:   process.env.NEXT_PUBLIC_PIX_CHAVE!,
      nome:    process.env.NEXT_PUBLIC_PIX_NOME!,
      cidade:  process.env.NEXT_PUBLIC_PIX_CIDADE!,
      valor:   total,
      txid,
      descricao: 'Yume Semijoias',
    })

    // Cria pedido
    const { data: pedido, error } = await supabase
      .from('pedidos')
      .insert({
        cliente_id: userId,
        tipo_venda: 'online',
        status: 'aguardando_pagamento',
        total,
        pix_chave: pix,
        endereco_entrega: end,
      })
      .select()
      .single()

    if (error || !pedido) { setLoading(false); alert('Erro ao criar pedido. Tente novamente.'); return }

    // Insere itens
    await supabase.from('pedido_itens').insert(
      itens.map(i => ({
        pedido_id: pedido.id,
        produto_id: i.produto.id,
        nome: i.produto.nome,
        preco: i.produto.preco,
        quantidade: i.quantidade,
      }))
    )

    localStorage.removeItem('yume_carrinho')
    window.dispatchEvent(new Event('yume_carrinho_atualizado'))
    setPixCode(pix)
    setPedidoId(pedido.id)
    setEtapa('pagamento')
    setLoading(false)
  }

  // ── ETAPA ENDEREÇO ──
  if (etapa === 'endereco') return (
    <>
      <Header />
      <div className="max-w-xl mx-auto px-6 py-16">
        <h1 className="font-cinzel text-2xl text-ink2 tracking-widest mb-8">Endereço de Entrega</h1>
        <div className="bg-white border border-border rounded-md p-8 space-y-5">
          <div>
            <label className="label-yume">CEP *</label>
            <input className="input-yume" value={end.cep} onChange={e => setEnd({...end, cep: e.target.value})} placeholder="00000-000" />
          </div>
          <div>
            <label className="label-yume">Rua *</label>
            <input className="input-yume" value={end.rua} onChange={e => setEnd({...end, rua: e.target.value})} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-yume">Número *</label>
              <input className="input-yume" value={end.numero} onChange={e => setEnd({...end, numero: e.target.value})} />
            </div>
            <div>
              <label className="label-yume">Bairro *</label>
              <input className="input-yume" value={end.bairro} onChange={e => setEnd({...end, bairro: e.target.value})} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label-yume">Cidade *</label>
              <input className="input-yume" value={end.cidade} onChange={e => setEnd({...end, cidade: e.target.value})} />
            </div>
            <div>
              <label className="label-yume">Estado *</label>
              <input className="input-yume" value={end.estado} onChange={e => setEnd({...end, estado: e.target.value})} maxLength={2} placeholder="SP" />
            </div>
          </div>
          <button
            onClick={() => setEtapa('revisao')}
            disabled={!end.rua || !end.numero || !end.cidade || !end.cep}
            className="btn-primary w-full py-4 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Continuar → Revisar Pedido
          </button>
        </div>
      </div>
    </>
  )

  // ── ETAPA REVISÃO ──
  if (etapa === 'revisao') return (
    <>
      <Header />
      <div className="max-w-xl mx-auto px-6 py-16">
        <h1 className="font-cinzel text-2xl text-ink2 tracking-widest mb-8">Revisar Pedido</h1>
        <div className="bg-white border border-border rounded-md p-8 mb-6">
          <h2 className="font-cinzel text-sm tracking-wider mb-4">Itens</h2>
          {itens.map(i => (
            <div key={i.produto.id} className="flex justify-between text-sm py-2 border-b border-border last:border-0">
              <span className="text-muted">{i.quantidade}x {i.produto.nome}</span>
              <span className="text-ink2">{formatarMoeda(i.produto.preco * i.quantidade)}</span>
            </div>
          ))}
          <div className="flex justify-between mt-4 pt-2">
            <span className="text-xs uppercase tracking-widest text-muted">Total</span>
            <span className="font-cormorant text-2xl text-rg-dark">{formatarMoeda(total)}</span>
          </div>
        </div>
        <div className="bg-white border border-border rounded-md p-8 mb-6">
          <h2 className="font-cinzel text-sm tracking-wider mb-3">Entrega</h2>
          <p className="text-sm text-muted">{end.rua}, {end.numero} — {end.bairro}<br/>{end.cidade}/{end.estado} · CEP {end.cep}</p>
          <button onClick={() => setEtapa('endereco')} className="text-xs text-rg-dark hover:underline mt-2 block">Alterar endereço</button>
        </div>
        <div className="bg-cream2 border border-border rounded-md p-6 mb-6 text-center">
          <div className="text-2xl mb-2">💠</div>
          <p className="font-cinzel text-sm tracking-wider mb-1">Pagamento via PIX</p>
          <p className="text-xs text-muted">Após confirmar, você receberá o código PIX para copiar e colar no seu banco.</p>
        </div>
        <button onClick={finalizarPedido} disabled={loading} className="btn-gold w-full py-4 text-sm">
          {loading ? 'Gerando pedido...' : '✦  Confirmar e Gerar PIX'}
        </button>
      </div>
    </>
  )

  // ── ETAPA PAGAMENTO (PIX) ──
  return (
    <>
      <Header />
      <div className="max-w-xl mx-auto px-6 py-16 text-center">
        <div className="text-4xl mb-4">💠</div>
        <h1 className="font-cinzel text-2xl text-ink2 tracking-widest mb-2">Pague via PIX</h1>
        <p className="text-muted font-garamond italic mb-8">Pedido #{pedidoId?.substring(0,8).toUpperCase()}</p>

        <div className="bg-white border border-border rounded-md p-8 mb-6">
          <p className="text-sm text-muted mb-4">Copie o código abaixo e cole no aplicativo do seu banco em <strong>PIX → Copia e Cola</strong>:</p>
          <div className="bg-cream2 rounded p-4 font-mono text-xs break-all text-ink2 mb-4 text-left">{pixCode}</div>
          <button
            onClick={() => { navigator.clipboard.writeText(pixCode); alert('Código copiado!') }}
            className="btn-gold w-full py-3"
          >
            📋 Copiar código PIX
          </button>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-md p-5 text-left mb-6">
          <p className="text-sm text-amber-800 font-medium mb-1">⚠️ Importante</p>
          <ul className="text-xs text-amber-700 space-y-1 list-disc pl-4">
            <li>O pagamento deve ser feito em até <strong>24 horas</strong>.</li>
            <li>Após o pagamento, confirmaremos por WhatsApp ou e-mail.</li>
            <li>Valor: <strong>{formatarMoeda(total)}</strong></li>
          </ul>
        </div>

        <div className="flex gap-3 justify-center">
          <a href="/" className="btn-outline">Voltar ao início</a>
          <a href="/conta/pedidos" className="btn-primary">Meus pedidos</a>
        </div>
      </div>
    </>
  )
}
