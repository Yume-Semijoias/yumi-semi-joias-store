'use client'
// app/conta/pedidos/page.tsx

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/loja/Header'
import { createClient, Pedido } from '@/lib/supabase'
import { formatarMoeda } from '@/lib/pix'
import { useFeatureFlags } from '@/lib/useFeatureFlags'

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  pendente:             { label: 'Pendente',             cls: 'badge-low' },
  aguardando_pagamento: { label: 'Aguardando PIX',       cls: 'badge-low' },
  pago:                 { label: 'Pago ✓',               cls: 'badge-ok'  },
  enviado:              { label: 'Enviado 📦',            cls: 'badge-online' },
  concluido:            { label: 'Concluído ✓',          cls: 'badge-ok'  },
  cancelado:            { label: 'Cancelado',            cls: 'badge-out' },
}

export default function MeusPedidos() {
  const flags = useFeatureFlags()
  const router  = useRouter()
  const [pedidos, setPedidos] = useState<Pedido[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const carregar = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/conta/login?next=/conta/pedidos'); return }

      const { data } = await supabase
        .from('pedidos')
        .select('*, pedido_itens(nome, quantidade, preco, subtotal)')
        .eq('cliente_id', user.id)
        .order('criado_em', { ascending: false })

      setPedidos(data || [])
      setLoading(false)
    }
    carregar()
  }, [])

  const pedidosDisabled = flags.catalogo_somente || !flags.pedidos_ativos

  if (pedidosDisabled) {
    return (
      <>
        <Header />
        <div className="max-w-3xl mx-auto px-6 py-24 text-center">
          <h1 className="font-cinzel text-2xl text-ink2 tracking-widest mb-6">Pedidos desativados</h1>
          <p className="text-muted mb-8">O modo catálogo está ativo, então o histórico de pedidos não está disponível.</p>
          <a href="/loja" className="btn-primary">Ver Catálogo</a>
        </div>
      </>
    )
  }

  return (
    <>
      <Header />
      <div className="max-w-3xl mx-auto px-6 py-16">
        <h1 className="font-cinzel text-2xl text-ink2 tracking-widest mb-10">Meus Pedidos</h1>

        {loading ? (
          <p className="text-center text-muted font-garamond italic py-20">Carregando pedidos...</p>
        ) : pedidos.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-4xl mb-4">🧾</div>
            <p className="font-garamond italic text-muted mb-6">Você ainda não fez nenhum pedido.</p>
            <a href="/loja" className="btn-primary">Ver catálogo</a>
          </div>
        ) : (
          <div className="space-y-5">
            {pedidos.map(p => {
              const st = STATUS_LABEL[p.status] || { label: p.status, cls: 'badge-low' }
              return (
                <div key={p.id} className="bg-white border border-border rounded-md overflow-hidden">
                  <div className="flex items-center justify-between px-6 py-4 bg-parchment border-b border-border flex-wrap gap-3">
                    <div>
                      <span className="font-cinzel text-base text-ink2">Pedido #{String(p.numero).padStart(4,'0')}</span>
                      <span className="text-xs text-muted ml-3">{new Date(p.criado_em).toLocaleDateString('pt-BR')}</span>
                    </div>
                    <span className={`text-xs px-3 py-1 rounded-full ${st.cls}`}>{st.label}</span>
                  </div>
                  <div className="px-6 py-4">
                    {p.pedido_itens?.map(i => (
                      <div key={i.id} className="flex justify-between text-sm py-1.5 text-muted border-b border-border/50 last:border-0">
                        <span>{i.quantidade}x {i.nome}</span>
                        <span>{formatarMoeda(i.subtotal)}</span>
                      </div>
                    ))}
                    <div className="flex justify-between mt-4 pt-2">
                      <span className="text-xs uppercase tracking-widest text-muted">Total</span>
                      <span className="font-cormorant text-2xl text-rg-dark">{formatarMoeda(p.total)}</span>
                    </div>
                    {p.status === 'aguardando_pagamento' && p.pix_chave && (
                      <div className="mt-4 bg-cream2 rounded p-4">
                        <p className="text-xs text-muted mb-2">Código PIX (Copia e Cola):</p>
                        <p className="font-mono text-xs break-all text-ink2 mb-3">{p.pix_chave}</p>
                        <button onClick={() => { navigator.clipboard.writeText(p.pix_chave!); alert('Copiado!') }}
                          className="btn-gold text-xs py-2 px-4">📋 Copiar PIX</button>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </>
  )
}
