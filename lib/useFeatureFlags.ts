'use client'

import { useEffect, useState } from 'react'
import { FeatureFlags, normalizeFlags, DEFAULT_FEATURE_FLAGS } from '@/lib/featureFlags'

const INITIAL_FEATURE_FLAGS: FeatureFlags = {
  catalogo_somente: false,
  carrinho_ativo: false,
  checkout_ativo: false,
  pedidos_ativos: false,
  login_ativo: false,
  loaded: false,
}

export function useFeatureFlags() {
  const [flags, setFlags] = useState<FeatureFlags>(INITIAL_FEATURE_FLAGS)

  useEffect(() => {
    fetch('/api/configuracoes')
      .then(res => res.json())
      .then(data => {
        if (data?.data) {
          setFlags({ ...normalizeFlags(data.data), loaded: true })
        } else {
          setFlags({ ...INITIAL_FEATURE_FLAGS, loaded: true })
        }
      })
      .catch(() => {
        setFlags({ ...INITIAL_FEATURE_FLAGS, loaded: true })
      })
  }, [])

  return flags
}
