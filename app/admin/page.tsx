'use client'
// app/admin/page.tsx — Painel Administrativo Yume

export const dynamic = 'force-dynamic'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient, Produto, Pedido, Vendedor } from '@/lib/supabase'
import { formatarMoeda } from '@/lib/pix'
import { FeatureFlags, normalizeFlags } from '@/lib/featureFlags'

type Aba = 'dashboard' | 'produtos' | 'estoque' | 'pedidos' | 'vendedores' | 'vendas' | 'configuracoes'

const STATUS_OPTIONS = ['pendente','aguardando_pagamento','pago','enviado','concluido','cancelado']

export default function Admin() {
  const router = useRouter()
  const [aba, setAba]           = useState<Aba>('dashboard')
  const [autorizado, setAut]    = useState(false)
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [pedidos, setPedidos]   = useState<Pedido[]>([])
  const [vendedores, setVend]   = useState<Vendedor[]>([])
  const [flags, setFlags]       = useState<FeatureFlags | null>(null)
  const [savingFlag, setSavingFlag] = useState(false)
  const [busca, setBusca]       = useState('')

  // modal produto
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState<string|null>(null)
  const [form, setForm] = useState({ nome:'', descricao:'', preco:'', categoria_id:'1', emoji:'💍', estoque:'0', estoque_min:'3', foto_url:'' })

  // modal vendedor
  const [modalVendedor, setModalVendedor] = useState(false)
  const [editVendedorId, setEditVendedorId] = useState<string|null>(null)
  const [formVendedor, setFormVendedor] = useState({ nome:'', telefone:'', observacao:'', comissao:'10', ativo:true })

  useEffect(() => {
    const init = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/conta/login'); return }
      const { data: perfil } = await supabase.from('perfis').select('is_admin').eq('id', user.id).single()
      if (!perfil?.is_admin) { router.push('/'); return }
      setAut(true)
      await Promise.all([carregar(supabase), carregarConfig()])
    }
    init()
  }, [])

  const supabase = createClient()

  // ── Utilitários ──
  function formatarTelefone(telefone: string) {
    const limpo = telefone.replace(/\D/g, '')
    if (limpo.length === 11) {
      return `(${limpo.slice(0,2)}) ${limpo.slice(2,7)}-${limpo.slice(7)}`
    }
    return telefone
  }

  function aplicarMascaraTelefone(value: string) {
    const digitos = value.replace(/\D/g, '').slice(0, 11)
    if (digitos.length <= 2) return digitos
    if (digitos.length <= 7) return `(${digitos.slice(0,2)}) ${digitos.slice(2)}`
    return `(${digitos.slice(0,2)}) ${digitos.slice(2,7)}-${digitos.slice(7)}`
  }

  async function carregar(sb = supabase) {
    const [{ data: p }, { data: ped }, { data: v }] = await Promise.all([
      sb.from('produtos').select('*, categorias(nome,slug)').order('nome'),
      sb.from('pedidos').select('*, pedido_itens(nome,quantidade,preco,subtotal), vendedores(nome), perfis(nome)').order('criado_em', { ascending: false }),
      sb.from('vendedores').select('*').order('nome'),
    ])
    setProdutos(p || [])
    setPedidos(ped || [])
    setVend(v || [])
  }

  async function carregarConfig() {
    const resp = await fetch('/api/admin/configuracoes')
    const json = await resp.json()
    setFlags(normalizeFlags(json.data || []))
  }

  async function atualizarFlag(chave: keyof FeatureFlags, valor: boolean) {
    if (!flags) return
    setSavingFlag(true)
    const resp = await fetch('/api/admin/configuracoes', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chave, valor }),
    })
    const json = await resp.json()
    if (json.ok) {
      setFlags({ ...flags, [chave]: valor })
    }
    setSavingFlag(false)
  }

  // ── Produto ──
  function abrirModal(p?: Produto) {
    if (p) {
      setEditId(p.id)
      setForm({ nome: p.nome, descricao: p.descricao||'', preco: String(p.preco), categoria_id: String(p.categoria_id), emoji: p.emoji||'💍', estoque: String(p.estoque), estoque_min: String(p.estoque_min), foto_url: p.foto_url||'' })
    } else {
      setEditId(null)
      setForm({ nome:'', descricao:'', preco:'', categoria_id:'1', emoji:'💍', estoque:'0', estoque_min:'3', foto_url:'' })
    }
    setModal(true)
  }

  async function salvarProduto() {
    const dados = { nome: form.nome, descricao: form.descricao, preco: parseFloat(form.preco), categoria_id: parseInt(form.categoria_id), emoji: form.emoji, estoque: parseInt(form.estoque), estoque_min: parseInt(form.estoque_min), foto_url: form.foto_url || null }
    if (editId) await supabase.from('produtos').update(dados).eq('id', editId)
    else        await supabase.from('produtos').insert(dados)
    setModal(false); carregar()
  }

  async function excluirProduto(id: string) {
    if (!confirm('Remover produto?')) return
    await supabase.from('produtos').update({ ativo: false }).eq('id', id)
    carregar()
  }

  // ── Vendedor ──
  function abrirModalVendedor(v?: Vendedor) {
    if (v) {
      setEditVendedorId(v.id)
      setFormVendedor({
        nome: v.nome,
        telefone: v.telefone || '',
        observacao: v.observacao || '',
        comissao: String(v.comissao ?? 10),
        ativo: v.ativo ?? true,
      })
    } else {
      setEditVendedorId(null)
      setFormVendedor({ nome:'', telefone:'', observacao:'', comissao:'10', ativo:true })
    }
    setModalVendedor(true)
  }

  async function salvarVendedor() {
    const nome = formVendedor.nome.trim()
    const comissaoValor = parseFloat(formVendedor.comissao)
    if (!nome) {
      alert('Nome é obrigatório')
      return
    }
    if (Number.isNaN(comissaoValor) || comissaoValor < 0) {
      alert('Comissão inválida')
      return
    }

    const dados = {
      nome,
      telefone: formVendedor.telefone || null,
      observacao: formVendedor.observacao || null,
      comissao: comissaoValor,
      ativo: formVendedor.ativo,
    }
    const url = editVendedorId ? `/api/vendedores/${editVendedorId}` : '/api/vendedores'
    let res
    try {
      res = await fetch(url, {
        method: editVendedorId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(dados),
      })
    } catch (error) {
      alert('Erro de rede ao salvar vendedor')
      return
    }

    const json = await res.json()
    if (!res.ok || json?.ok === false) {
      alert(json?.erro || 'Erro ao salvar vendedor')
      return
    }

    setModalVendedor(false)
    carregar()
  }

  async function excluirVendedor(id: string) {
    if (!confirm('Remover vendedor?')) return
    const res = await fetch(`/api/vendedores/${id}`, { method: 'DELETE', credentials: 'include' })
    const json = await res.json()
    if (!res.ok || json?.ok === false) {
      alert(json?.erro || 'Erro ao remover vendedor')
      return
    }
    carregar()
  }

  async function atualizarEstoque(id: string, qty: number) {
    await supabase.from('produtos').update({ estoque: qty }).eq('id', id)
    await supabase.from('estoque_historico').insert({ produto_id: id, quantidade_nova: qty, motivo: 'ajuste manual' })
    carregar()
  }

  async function atualizarStatusPedido(id: string, status: string) {
    await supabase.from('pedidos').update({ status }).eq('id', id)
    carregar()
  }

  if (!autorizado) return <div className="flex items-center justify-center h-screen text-muted font-garamond italic">Verificando acesso...</div>

  const receita    = pedidos.filter(p => ['pago','enviado','concluido'].includes(p.status)).reduce((s,p) => s+p.total, 0)
  const estoqueBaixo = produtos.filter(p => p.estoque <= p.estoque_min && p.estoque > 0).length
  const prodFiltrados = produtos.filter(p => p.nome.toLowerCase().includes(busca.toLowerCase()))

  const SIDEBAR: { id: Aba; icon: string; label: string }[] = [
    { id:'dashboard',  icon:'📊', label:'Dashboard'    },
    { id:'produtos',   icon:'💍', label:'Produtos'     },
    { id:'estoque',    icon:'📦', label:'Estoque'      },
    { id:'pedidos',    icon:'🧾', label:'Pedidos'      },
    { id:'vendedores', icon:'👥', label:'Vendedores'   },
    { id:'vendas',     icon:'📈', label:'Relatório'    },
    { id:'configuracoes', icon:'⚙️', label:'Configurações' },
  ]

  return (
    <div className="min-h-screen bg-[#F0EBE3]">
      <div className="lg:flex min-h-screen">
        {/* Sidebar */}
        <aside className="hidden lg:flex w-56 bg-ink flex-shrink-0 flex flex-col">
          <div className="p-6 border-b border-white/10">
            <div className="font-cinzel text-rg-light tracking-widest text-sm">YUME</div>
            <div className="font-garamond italic text-muted text-xs mt-1">Painel Admin</div>
          </div>
          <nav className="flex-1 py-4">
            {SIDEBAR.map(s => (
              <button key={s.id} onClick={() => setAba(s.id)}
                className={`w-full flex items-center gap-3 px-6 py-3.5 text-xs tracking-wider transition-all text-left border-l-2
                  ${aba === s.id ? 'bg-rg/10 text-rg-light border-rg' : 'text-white/40 border-transparent hover:text-white/70 hover:bg-white/5'}`}>
                <span>{s.icon}</span> {s.label}
              </button>
            ))}
          </nav>
          <button onClick={() => { supabase.auth.signOut(); router.push('/') }}
            className="p-4 text-xs text-white/30 hover:text-white/60 transition-colors text-left border-t border-white/10">
            ← Sair do painel
          </button>
        </aside>

        {/* Conteúdo */}
        <main className="flex-1 overflow-y-auto">
          <div className="lg:hidden bg-ink px-4 py-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-cinzel text-rg-light tracking-widest text-sm">YUME</div>
                <div className="font-garamond italic text-muted text-[11px] mt-1">Painel Admin</div>
              </div>
            </div>
            <div className="mt-4 overflow-x-auto">
              <div className="flex gap-2 min-w-max pr-4">
                {SIDEBAR.map(s => (
                  <button key={s.id} onClick={() => setAba(s.id)}
                    className={`flex items-center gap-2 min-w-max rounded-full border border-white/10 px-4 py-2 text-[11px] tracking-wide transition-all
                      ${aba === s.id ? 'bg-rg/10 text-rg-light border-rg' : 'text-white/40 hover:text-white/70 hover:bg-white/10'}`}>
                    <span>{s.icon}</span> {s.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

        {/* ─ DASHBOARD ─ */}
        {aba === 'dashboard' && (
          <div>
            <div className="bg-white border-b border-border px-4 md:px-8 py-5">
              <h1 className="font-cinzel text-xl text-ink2 tracking-wide">Dashboard</h1>
              <p className="text-xs text-muted mt-1">Visão geral do negócio</p>
            </div>
            <div className="p-4 md:p-8">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">
                {[
                  { icon:'💰', val: formatarMoeda(receita),   label:'Receita Confirmada' },
                  { icon:'🧾', val: pedidos.length,           label:'Total de Pedidos'   },
                  { icon:'💍', val: produtos.filter(p=>p.ativo).length, label:'Produtos Ativos' },
                  { icon:'⚠️', val: estoqueBaixo,             label:'Estoque Baixo'      },
                ].map(s => (
                  <div key={s.label} className="bg-white border border-border rounded-md p-6">
                    <div className="text-2xl mb-2">{s.icon}</div>
                    <div className="font-cormorant text-3xl text-ink2">{s.val}</div>
                    <div className="text-xs text-muted uppercase tracking-widest mt-1">{s.label}</div>
                  </div>
                ))}
              </div>
              {/* Últimos pedidos */}
              <div className="bg-white border border-border rounded-md overflow-x-auto">
                <div className="px-6 py-4 border-b border-border"><span className="font-cinzel text-sm tracking-wider">Últimos Pedidos</span></div>
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="text-[10px] uppercase tracking-widest text-muted bg-parchment">
                    <th className="text-left px-6 py-3">Pedido</th><th className="text-left px-4 py-3">Cliente</th>
                    <th className="text-left px-4 py-3">Total</th><th className="text-left px-4 py-3">Status</th>
                  </tr></thead>
                  <tbody>
                    {pedidos.slice(0,8).map(p => (
                      <tr key={p.id} className="border-t border-border/50 hover:bg-parchment/50">
                        <td className="px-6 py-3 font-cinzel text-xs">#{String(p.numero).padStart(4,'0')}<br/><span className="font-sans text-muted text-[10px]">{new Date(p.criado_em).toLocaleDateString('pt-BR')}</span></td>
                        <td className="px-4 py-3 text-muted text-xs">{p.perfis?.nome || p.cliente_nome || '—'}</td>
                        <td className="px-4 py-3 font-cormorant text-lg text-rg-dark">{formatarMoeda(p.total)}</td>
                        <td className="px-4 py-3"><span className="badge-low text-[10px] px-2 py-0.5 rounded-full">{p.status}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ─ PRODUTOS ─ */}
        {aba === 'produtos' && (
          <div>
            <div className="bg-white border-b border-border px-4 md:px-8 py-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div><h1 className="font-cinzel text-xl text-ink2 tracking-wide">Produtos</h1><p className="text-xs text-muted mt-1">Gerencie o catálogo</p></div>
              <button onClick={() => abrirModal()} className="btn-gold text-xs py-2.5 px-5">+ Novo Produto</button>
            </div>
            <div className="p-4 md:p-8">
              <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="🔍  Buscar produto..." className="input-yume max-w-sm mb-6" />
              <div className="bg-white border border-border rounded-md overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="text-[10px] uppercase tracking-widest text-muted bg-parchment border-b border-border">
                    <th className="text-left px-6 py-3">Produto</th><th className="text-left px-4 py-3">Preço</th>
                    <th className="text-left px-4 py-3">Estoque</th><th className="text-left px-4 py-3">Status</th><th className="px-4 py-3"></th>
                  </tr></thead>
                  <tbody>
                    {prodFiltrados.map(p => {
                      const st = p.estoque===0 ? 'badge-out' : p.estoque<=p.estoque_min ? 'badge-low' : 'badge-ok'
                      const sl = p.estoque===0 ? 'Esgotado' : p.estoque<=p.estoque_min ? 'Baixo' : 'Normal'
                      return (
                        <tr key={p.id} className="border-t border-border/50 hover:bg-parchment/50">
                          <td className="px-6 py-3"><strong className="text-ink2">{p.emoji} {p.nome}</strong><br/><span className="text-muted text-xs">{p.categorias?.nome}</span></td>
                          <td className="px-4 py-3 font-cormorant text-xl text-rg-dark">{formatarMoeda(p.preco)}</td>
                          <td className="px-4 py-3">{p.estoque}</td>
                          <td className="px-4 py-3"><span className={`${st} text-[10px] px-2 py-0.5 rounded-full`}>{sl}</span></td>
                          <td className="px-4 py-3 flex gap-2 justify-end">
                            <button onClick={() => abrirModal(p)} className="text-xs border border-border px-3 py-1.5 rounded hover:border-rg hover:text-rg-dark transition-colors">✏️</button>
                            <button onClick={() => excluirProduto(p.id)} className="text-xs bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded hover:bg-red-100 transition-colors">🗑</button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ─ ESTOQUE ─ */}
        {aba === 'estoque' && (
          <div>
            <div className="bg-white border-b border-border px-4 md:px-8 py-5">
              <h1 className="font-cinzel text-xl text-ink2 tracking-wide">Controle de Estoque</h1>
              <p className="text-xs text-muted mt-1">Estoque unificado — online + presencial + vendedores</p>
            </div>
            <div className="p-4 md:p-8">
              <div className="bg-white border border-border rounded-md overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="text-[10px] uppercase tracking-widest text-muted bg-parchment border-b border-border">
                    <th className="text-left px-6 py-3">Produto</th><th className="text-left px-4 py-3">Atual</th>
                    <th className="text-left px-4 py-3">Mínimo</th><th className="text-left px-4 py-3">Status</th><th className="px-4 py-3">Ajustar</th>
                  </tr></thead>
                  <tbody>
                    {produtos.filter(p => p.ativo).map(p => {
                      const st = p.estoque===0 ? 'badge-out' : p.estoque<=p.estoque_min ? 'badge-low' : 'badge-ok'
                      const sl = p.estoque===0 ? 'Esgotado' : p.estoque<=p.estoque_min ? 'Baixo' : 'Normal'
                      return (
                        <tr key={p.id} className="border-t border-border/50 hover:bg-parchment/50">
                          <td className="px-6 py-3"><strong>{p.emoji} {p.nome}</strong></td>
                          <td className="px-4 py-3 font-cormorant text-2xl text-ink2 font-semibold">{p.estoque}</td>
                          <td className="px-4 py-3 text-muted">{p.estoque_min}</td>
                          <td className="px-4 py-3"><span className={`${st} text-[10px] px-2 py-0.5 rounded-full`}>{sl}</span></td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <button onClick={() => atualizarEstoque(p.id, Math.max(0, p.estoque - 1))} className="w-7 h-7 border border-border rounded text-muted hover:bg-cream flex items-center justify-center">−</button>
                              <span className="w-8 text-center text-sm">{p.estoque}</span>
                              <button onClick={() => atualizarEstoque(p.id, p.estoque + 1)} className="w-7 h-7 border border-border rounded text-muted hover:bg-cream flex items-center justify-center">+</button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ─ PEDIDOS ─ */}
        {aba === 'pedidos' && (
          <div>
            <div className="bg-white border-b border-border px-4 md:px-8 py-5">
              <h1 className="font-cinzel text-xl text-ink2 tracking-wide">Pedidos</h1>
              <p className="text-xs text-muted mt-1">Gerencie e atualize o status dos pedidos</p>
            </div>
            <div className="p-4 md:p-8 space-y-4">
              {pedidos.map(p => (
                <div key={p.id} className="bg-white border border-border rounded-md overflow-hidden">
                  <div className="flex items-center justify-between px-6 py-4 bg-parchment border-b border-border flex-wrap gap-3">
                    <div>
                      <span className="font-cinzel text-base text-ink2">#{String(p.numero).padStart(4,'0')}</span>
                      <span className="text-xs text-muted ml-3">{new Date(p.criado_em).toLocaleDateString('pt-BR')}</span>
                      <span className="text-xs text-muted ml-3">{p.perfis?.nome || p.cliente_nome || 'Sem cadastro'}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        value={p.status}
                        onChange={e => atualizarStatusPedido(p.id, e.target.value)}
                        className="text-xs border border-border rounded px-3 py-1.5 bg-white focus:outline-none focus:border-rg"
                      >
                        {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                      <span className="font-cormorant text-xl text-rg-dark">{formatarMoeda(p.total)}</span>
                    </div>
                  </div>
                  <div className="px-6 py-4">
                    {p.pedido_itens?.map((i, idx) => (
                      <div key={idx} className="flex justify-between text-sm text-muted py-1 border-b border-border/40 last:border-0">
                        <span>{i.quantidade}x {i.nome}</span>
                        <span>{formatarMoeda(i.subtotal)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─ VENDEDORES ─ */}
        {aba === 'vendedores' && (
          <div>
            <div className="bg-white border-b border-border px-4 md:px-8 py-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div><h1 className="font-cinzel text-xl text-ink2 tracking-wide">Vendedores</h1><p className="text-xs text-muted mt-1">Gerencie os vendedores</p></div>
              <button onClick={() => abrirModalVendedor()} className="btn-gold text-xs py-2.5 px-5">+ Novo Vendedor</button>
            </div>
            <div className="p-4 md:p-8">
              <div className="bg-white border border-border rounded-md overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="text-[10px] uppercase tracking-widest text-muted bg-parchment border-b border-border">
                    <th className="text-left px-6 py-3">Nome</th><th className="text-left px-4 py-3">Telefone</th>
                    <th className="text-left px-4 py-3">Comissão</th><th className="text-left px-4 py-3">Status</th>
                    <th className="text-left px-4 py-3">Observação</th><th className="px-4 py-3"></th>
                  </tr></thead>
                  <tbody>
                    {vendedores.map(v => (
                      <tr key={v.id} className="border-t border-border/50 hover:bg-parchment/50">
                        <td className="px-6 py-3"><strong className="text-ink2">{v.nome}</strong></td>
                        <td className="px-4 py-3 text-muted">{v.telefone ? formatarTelefone(v.telefone) : '-'}</td>
                        <td className="px-4 py-3">{Number(v.comissao).toFixed(2)}%</td>
                        <td className="px-4 py-3">
                          <span className={`${v.ativo ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'} inline-flex text-[10px] uppercase px-2 py-1 rounded-full`}>{v.ativo ? 'Ativo' : 'Inativo'}</span>
                        </td>
                        <td className="px-4 py-3 text-muted">{v.observacao || '-'}</td>
                        <td className="px-4 py-3 flex gap-2 justify-end">
                          <button onClick={() => abrirModalVendedor(v)} className="text-xs border border-border px-3 py-1.5 rounded hover:border-rg hover:text-rg-dark transition-colors">✏️</button>
                          <button onClick={() => excluirVendedor(v.id)} className="text-xs bg-red-50 text-red-600 border border-red-200 px-3 py-1.5 rounded hover:bg-red-100 transition-colors">🗑</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ─ RELATÓRIO ─ */}
        {aba === 'vendas' && (
          <div>
            <div className="bg-white border-b border-border px-4 md:px-8 py-5">
              <h1 className="font-cinzel text-xl text-ink2 tracking-wide">Relatório de Vendas</h1>
            </div>
            <div className="p-4 md:p-8">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">
                {(['online','presencial','vendedor'] as const).map(tipo => {
                  const total = pedidos.filter(p=>p.tipo_venda===tipo && ['pago','enviado','concluido'].includes(p.status)).reduce((s,p)=>s+p.total,0)
                  const icons = { online:'🌐', presencial:'🏪', vendedor:'🤝' }
                  const labels = { online:'Online', presencial:'Presencial', vendedor:'Via Vendedor' }
                  return (
                    <div key={tipo} className="bg-white border border-border rounded-md p-6">
                      <div className="text-2xl mb-2">{icons[tipo]}</div>
                      <div className="font-cormorant text-3xl text-rg-dark">{formatarMoeda(total)}</div>
                      <div className="text-xs text-muted uppercase tracking-widest mt-1">{labels[tipo]}</div>
                    </div>
                  )
                })}
              </div>
              <div className="bg-white border border-border rounded-md overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead><tr className="text-[10px] uppercase tracking-widest text-muted bg-parchment border-b border-border">
                    <th className="text-left px-6 py-3">Pedido</th><th className="text-left px-4 py-3">Data</th>
                    <th className="text-left px-4 py-3">Canal</th><th className="text-left px-4 py-3">Cliente</th>
                    <th className="text-left px-4 py-3">Total</th><th className="text-left px-4 py-3">Status</th>
                  </tr></thead>
                  <tbody>
                    {pedidos.map(p => (
                      <tr key={p.id} className="border-t border-border/50 hover:bg-parchment/50">
                        <td className="px-6 py-3 font-cinzel text-xs">#{String(p.numero).padStart(4,'0')}</td>
                        <td className="px-4 py-3 text-muted text-xs">{new Date(p.criado_em).toLocaleDateString('pt-BR')}</td>
                        <td className="px-4 py-3"><span className="text-[10px] px-2 py-0.5 rounded-full badge-online">{p.tipo_venda}</span></td>
                        <td className="px-4 py-3 text-muted text-xs">{p.perfis?.nome || p.cliente_nome || '—'}</td>
                        <td className="px-4 py-3 font-cormorant text-lg text-rg-dark">{formatarMoeda(p.total)}</td>
                        <td className="px-4 py-3 text-xs text-muted">{p.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {aba === 'configuracoes' && (
          <div>
            <div className="bg-white border-b border-border px-4 md:px-8 py-5">
              <h1 className="font-cinzel text-xl text-ink2 tracking-wide">Configurações</h1>
              <p className="text-xs text-muted mt-1">Ative ou desative recursos do site.</p>
            </div>
            <div className="p-4 md:p-8 space-y-4">
              {flags ? (
                ([
                  { chave: 'catalogo_somente', label: 'Modo catálogo somente' },
                  { chave: 'carrinho_ativo', label: 'Carrinho ativo' },
                  { chave: 'checkout_ativo', label: 'Checkout ativo' },
                  { chave: 'pedidos_ativos', label: 'Pedidos ativos' },
                  { chave: 'login_ativo', label: 'Login ativo' },
                ] as const).map(item => (
                  <div key={item.chave} className="flex items-center justify-between bg-white border border-border rounded-md p-4">
                    <div>
                      <div className="font-cinzel text-sm text-ink2">{item.label}</div>
                      <div className="text-xs text-muted">{item.chave === 'catalogo_somente' ? 'Exibe apenas catálogo e desabilita compras.' : 'Permite este recurso no site.'}</div>
                    </div>
                    <label className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={flags[item.chave]}
                        onChange={e => atualizarFlag(item.chave, e.target.checked)}
                        disabled={savingFlag}
                        className="h-5 w-5 rounded border border-border"
                      />
                    </label>
                  </div>
                ))) : (
                <div className="text-center text-muted py-10">Carregando configurações...</div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Modal Produto */}
      {modal && (
        <div className="fixed inset-0 bg-ink/60 z-50 flex items-center justify-center p-6 backdrop-blur-sm">
          <div className="bg-white rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-ink px-7 py-5 flex items-center justify-between">
              <span className="font-cinzel text-cream tracking-widest">{editId ? 'Editar Produto' : 'Novo Produto'}</span>
              <button onClick={() => setModal(false)} className="text-muted hover:text-rg-light text-xl">✕</button>
            </div>
            <div className="p-7 space-y-4">
              {[
                { label:'Nome *', key:'nome', type:'text', placeholder:'Ex: Anel Sakura' },
                { label:'Descrição', key:'descricao', type:'text', placeholder:'Descreva o produto' },
                { label:'Preço (R$) *', key:'preco', type:'number', placeholder:'0,00' },
                { label:'Emoji', key:'emoji', type:'text', placeholder:'💍' },
                { label:'Estoque *', key:'estoque', type:'number', placeholder:'0' },
                { label:'Estoque Mínimo', key:'estoque_min', type:'number', placeholder:'3' },
                { label:'URL da Foto', key:'foto_url', type:'url', placeholder:'https://...' },
              ].map(f => (
                <div key={f.key}>
                  <label className="label-yume">{f.label}</label>
                  <input type={f.type} value={(form as Record<string,string>)[f.key]} placeholder={f.placeholder}
                    onChange={e => setForm(prev => ({ ...prev, [f.key]: e.target.value }))}
                    className="input-yume" />
                </div>
              ))}
              <div>
                <label className="label-yume">Categoria *</label>
                <select value={form.categoria_id} onChange={e => setForm(f => ({...f, categoria_id: e.target.value}))} className="input-yume">
                  <option value="1">Anéis</option><option value="2">Colares</option>
                  <option value="3">Brincos</option><option value="4">Pulseiras</option>
                  <option value="5">Tornozeleiras</option>
                </select>
              </div>
            </div>
            <div className="px-7 py-5 border-t border-border bg-parchment flex gap-3 justify-end">
              <button onClick={() => setModal(false)} className="btn-outline">Cancelar</button>
              <button onClick={salvarProduto} className="btn-gold">Salvar Produto</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Vendedor */}
      {modalVendedor && (
        <div className="fixed inset-0 bg-ink/60 z-50 flex items-center justify-center p-6 backdrop-blur-sm">
          <div className="bg-white rounded-lg w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="bg-ink px-7 py-5 flex items-center justify-between">
              <span className="font-cinzel text-cream tracking-widest">{editVendedorId ? 'Editar Vendedor' : 'Novo Vendedor'}</span>
              <button onClick={() => setModalVendedor(false)} className="text-muted hover:text-rg-light text-xl">✕</button>
            </div>
            <div className="p-7 space-y-4">
              <div>
                <label className="label-yume">Nome *</label>
                <input type="text" value={formVendedor.nome} placeholder="Nome do vendedor"
                  onChange={e => setFormVendedor(prev => ({ ...prev, nome: e.target.value }))}
                  className="input-yume" />
              </div>
              <div>
                <label className="label-yume">Telefone</label>
                <input type="text" value={formVendedor.telefone} placeholder="(XX) XXXXX-XXXX"
                  onChange={e => setFormVendedor(prev => ({ ...prev, telefone: aplicarMascaraTelefone(e.target.value) }))}
                  className="input-yume" maxLength={15} />
              </div>
              <div>
                <label className="label-yume">Comissão (%)</label>
                <input type="number" min="0" max="100" step="0.01" value={formVendedor.comissao}
                  onChange={e => setFormVendedor(prev => ({ ...prev, comissao: e.target.value }))}
                  className="input-yume" />
              </div>
              <div className="flex items-center gap-3">
                <label className="label-yume mb-0">Ativo</label>
                <input type="checkbox" checked={formVendedor.ativo}
                  onChange={e => setFormVendedor(prev => ({ ...prev, ativo: e.target.checked }))}
                />
              </div>
              <div>
                <label className="label-yume">Observação</label>
                <textarea value={formVendedor.observacao} placeholder="Observações sobre o vendedor"
                  onChange={e => setFormVendedor(prev => ({ ...prev, observacao: e.target.value }))}
                  className="input-yume" rows={3} />
              </div>
            </div>
            <div className="px-7 py-5 border-t border-border bg-parchment flex gap-3 justify-end">
              <button onClick={() => setModalVendedor(false)} className="btn-outline">Cancelar</button>
              <button onClick={salvarVendedor} className="btn-gold">Salvar Vendedor</button>
            </div>
          </div>
        </div>
      )}
    </div>
    </div>
    )
  }
