'use client'

import { useEffect, useState } from 'react'
import { FeatureFlags, normalizeFlags, DEFAULT_FEATURE_FLAGS } from '@/lib/featureFlags'

export function useFeatureFlags() {
  const [flags, setFlags] = useState<FeatureFlags>(DEFAULT_FEATURE_FLAGS)

  useEffect(() => {
    fetch('/api/configuracoes')
      .then(res => res.json())
      .then(data => {
        if (data?.data) {
          setFlags(normalizeFlags(data.data))
        }
      })
      .catch(() => {
        setFlags(DEFAULT_FEATURE_FLAGS)
      })
  }, [])

  return flags
}
