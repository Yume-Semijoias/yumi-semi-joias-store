'use client'
// app/conta/cadastro/page.tsx

export const dynamic = 'force-dynamic'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Header from '@/components/loja/Header'

export default function Cadastro() {
  const router = useRouter()
  const [form, setForm] = useState({ nome: '', email: '', senha: '', confirmar: '' })
  const [erro, setErro]     = useState('')
  const [loading, setLoading] = useState(false)

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  async function cadastrar(e: React.FormEvent) {
    e.preventDefault()
    if (form.senha !== form.confirmar) { setErro('As senhas não coincidem.'); return }
    if (form.senha.length < 6) { setErro('A senha deve ter pelo menos 6 caracteres.'); return }
    setLoading(true); setErro('')

    const { error } = await createClient().auth.signUp({
      email: form.email,
      password: form.senha,
      options: { data: { nome: form.nome } },
    })

    if (error) { setErro(error.message); setLoading(false) }
    else router.push('/?cadastro=ok')
  }

  return (
    <>
      <Header />
      <div className="min-h-[80vh] flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <span className="font-serif text-5xl text-rg opacity-40">夢</span>
            <h1 className="font-cinzel text-2xl text-ink2 tracking-widest mt-2">Criar Conta</h1>
            <p className="font-garamond italic text-muted mt-1">Junte-se à comunidade Yume</p>
          </div>

          <form onSubmit={cadastrar} className="bg-white border border-border rounded-md p-8 space-y-5">
            {erro && <div className="bg-red-50 text-red-700 text-sm p-3 rounded">{erro}</div>}
            <div>
              <label className="label-yume">Nome completo</label>
              <input value={form.nome} onChange={e => set('nome', e.target.value)}
                className="input-yume" required placeholder="Seu nome" />
            </div>
            <div>
              <label className="label-yume">E-mail</label>
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                className="input-yume" required placeholder="seu@email.com" />
            </div>
            <div>
              <label className="label-yume">Senha</label>
              <input type="password" value={form.senha} onChange={e => set('senha', e.target.value)}
                className="input-yume" required placeholder="Mínimo 6 caracteres" />
            </div>
            <div>
              <label className="label-yume">Confirmar senha</label>
              <input type="password" value={form.confirmar} onChange={e => set('confirmar', e.target.value)}
                className="input-yume" required placeholder="Repita a senha" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-4">
              {loading ? 'Criando conta...' : '→ Criar minha conta'}
            </button>
            <p className="text-center text-sm text-muted">
              Já tem conta?{' '}
              <Link href="/conta/login" className="text-rg-dark hover:underline">Entrar</Link>
            </p>
          </form>
        </div>
      </div>
    </>
  )
}
