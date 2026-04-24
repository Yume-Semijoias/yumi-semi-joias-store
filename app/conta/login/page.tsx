'use client'
// app/conta/login/page.tsx

import { useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import Header from '@/components/loja/Header'
import { Suspense } from 'react'

function LoginForm() {
  const router      = useRouter()
  const params      = useSearchParams()
  const next        = params.get('next') || '/'
  const [email, setEmail]   = useState('')
  const [senha, setSenha]   = useState('')
  const [erro, setErro]     = useState('')
  const [loading, setLoading] = useState(false)

  async function entrar(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setErro('')
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: senha }),
    })
    const result = await response.json()
    if (!response.ok) { setErro(result.error); setLoading(false) }
    else router.push(next)
  }

  return (
    <>
      <Header />
      <div className="min-h-[80vh] flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md">
          <div className="text-center mb-10">
            <span className="font-serif text-5xl text-rg opacity-40">夢</span>
            <h1 className="font-cinzel text-2xl text-ink2 tracking-widest mt-2">Entrar</h1>
            <p className="font-garamond italic text-muted mt-1">Bem-vinda de volta à Yume</p>
          </div>

          <form onSubmit={entrar} className="bg-white border border-border rounded-md p-8 space-y-5">
            {erro && <div className="bg-red-50 text-red-700 text-sm p-3 rounded">{erro}</div>}
            <div>
              <label className="label-yume">E-mail</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)}
                className="input-yume" required placeholder="seu@email.com" />
            </div>
            <div>
              <label className="label-yume">Senha</label>
              <input type="password" value={senha} onChange={e => setSenha(e.target.value)}
                className="input-yume" required placeholder="••••••••" />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full py-4">
              {loading ? 'Entrando...' : '→ Entrar'}
            </button>
            <p className="text-center text-sm text-muted">
              Não tem conta?{' '}
              <Link href="/conta/cadastro" className="text-rg-dark hover:underline">Cadastre-se</Link>
            </p>
          </form>
        </div>
      </div>
    </>
  )
}

export default function PaginaLogin() {
  return <Suspense><LoginForm /></Suspense>
}
