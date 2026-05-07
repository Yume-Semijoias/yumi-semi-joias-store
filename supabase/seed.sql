-- ═══════════════════════════════════════════════════
-- YUME SEMIJOIAS — Dados Iniciais (Seeding)
-- Execute este arquivo APÓS o schema.sql
-- ═══════════════════════════════════════════════════

-- ── Categorias ─────────────────────────────────────
insert into public.categorias (nome, slug) values
  ('Anéis',        'aneis'),
  ('Colares',      'colares'),
  ('Brincos',      'brincos'),
  ('Pulseiras',    'pulseiras'),
  ('Tornozeleiras','tornozeleiras')
on conflict (slug) do nothing;

-- ── Configurações ──────────────────────────────────
insert into public.configuracoes (chave, valor, descricao) values
  ('catalogo_somente', false, 'Modo catálogo sem carrinho e checkout'),
  ('carrinho_ativo', true, 'Permite usar o carrinho'),
  ('checkout_ativo', true, 'Permite finalizar o checkout'),
  ('pedidos_ativos', true, 'Permite visualizar pedidos no painel do cliente'),
  ('login_ativo', true, 'Permite login e cadastro dos clientes')
on conflict (chave) do nothing;

-- ── Produtos de Exemplo ────────────────────────────
insert into public.produtos (nome, descricao, preco, categoria_id, emoji, estoque, estoque_min) values
  ('Anel Sakura',         'Anel delicado em rose gold com detalhe floral inspirado na flor de cerejeira.',           89.90,  1, '💍', 12, 3),
  ('Colar Tsuki',         'Pingente lua crescente banhado a ouro com zircônias cravejadas.',                         129.90, 2, '🌙',  5, 3),
  ('Brinco Hana',         'Brincos com pérola de água doce e acabamento em rose gold.',                              74.90,  3, '🪷',  8, 4),
  ('Pulseira Yuki',       'Pulseira fina com entalhes delicados e brilho suave.',                                    99.90,  4, '✨',  0, 3),
  ('Tornozeleira Hoshi',  'Tornozeleira leve com pingentes de estrela dourada.',                                     59.90,  5, '⭐',  6, 2),
  ('Colar Kaze',          'Gargantilha maximalista banhada a ouro 18k, presença marcante.',                         159.90, 2, '📿',  3, 3)
on conflict do nothing;