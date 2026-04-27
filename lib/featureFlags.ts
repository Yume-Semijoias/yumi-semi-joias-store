export type FeatureFlags = {
  catalogo_somente: boolean
  carrinho_ativo: boolean
  checkout_ativo: boolean
  pedidos_ativos: boolean
  login_ativo: boolean
  loaded: boolean
}

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  catalogo_somente: false,
  carrinho_ativo: true,
  checkout_ativo: true,
  pedidos_ativos: true,
  login_ativo: true,
  loaded: true,
}

export function normalizeFlags(rows: { chave: string; valor: boolean }[]): FeatureFlags {
  return rows.reduce<FeatureFlags>((flags, row) => {
    if (row.chave in flags) {
      flags[row.chave as keyof FeatureFlags] = row.valor
    }
    return flags
  }, { ...DEFAULT_FEATURE_FLAGS })
}
