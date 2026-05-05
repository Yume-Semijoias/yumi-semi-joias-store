-- ═══════════════════════════════════════════════════
-- YUME SEMIJOIAS — Schema do Banco de Dados
-- Execute este arquivo no Supabase SQL Editor
-- supabase.com → seu projeto → SQL Editor → New Query
-- ═══════════════════════════════════════════════════

-- ── Extensão UUID ──────────────────────────────────
create extension if not exists "uuid-ossp";

-- ── Perfis de usuário ──────────────────────────────
-- Vinculado ao sistema de autenticação do Supabase
create table public.perfis (
  id          uuid references auth.users(id) on delete cascade primary key,
  nome        text,
  telefone    text,
  cpf         text,
  endereco    jsonb,          -- { rua, numero, bairro, cidade, estado, cep }
  is_admin    boolean default false,
  criado_em   timestamptz default now()
);

-- ── Categorias ─────────────────────────────────────
create table public.categorias (
  id        serial primary key,
  nome      text not null,
  slug      text not null unique
);
insert into public.categorias (nome, slug) values
  ('Anéis',        'aneis'),
  ('Colares',      'colares'),
  ('Brincos',      'brincos'),
  ('Pulseiras',    'pulseiras'),
  ('Tornozeleiras','tornozeleiras');

-- ── Produtos ───────────────────────────────────────
create table public.produtos (
  id            uuid default uuid_generate_v4() primary key,
  nome          text not null,
  descricao     text,
  preco         numeric(10,2) not null,
  categoria_id  int references public.categorias(id),
  emoji         text default '💍',
  foto_url      text,                   -- URL da imagem (Supabase Storage ou Cloudinary)
  estoque       int default 0 not null,
  estoque_min   int default 3,          -- alerta de estoque baixo
  ativo         boolean default true,
  criado_em     timestamptz default now(),
  atualizado_em timestamptz default now()
);

-- ── Vendedores ─────────────────────────────────────
create table public.vendedores (
  id          uuid default uuid_generate_v4() primary key,
  nome        varchar(255) not null,
  telefone    char(15),  -- formato: (XX) XXXXX-XXXX
  observacao  text,
  criado_em   timestamptz default now()
);

ALTER TABLE public.vendedores
  ADD COLUMN IF NOT EXISTS observacao text;

-- ── Configurações de recursos ───────────────────────
create table public.configuracoes (
  chave text primary key,
  valor boolean not null default false,
  descricao text
);

insert into public.configuracoes (chave, valor, descricao) values
  ('catalogo_somente', false, 'Modo catálogo sem carrinho e checkout'),
  ('carrinho_ativo', true, 'Permite usar o carrinho'),
  ('checkout_ativo', true, 'Permite finalizar o checkout'),
  ('pedidos_ativos', true, 'Permite visualizar pedidos no painel do cliente'),
  ('login_ativo', true, 'Permite login e cadastro dos clientes');

-- ── Pedidos ────────────────────────────────────────
create type tipo_venda as enum ('online', 'presencial', 'vendedor');
create type status_pedido as enum ('pendente', 'aguardando_pagamento', 'pago', 'enviado', 'concluido', 'cancelado');

create table public.pedidos (
  id              uuid default uuid_generate_v4() primary key,
  numero          serial,               -- número amigável ex: #1042
  cliente_id      uuid references public.perfis(id),
  cliente_nome    text,                 -- para vendas presenciais sem cadastro
  tipo_venda      tipo_venda default 'online',
  vendedor_id     uuid references public.vendedores(id),
  status          status_pedido default 'pendente',
  total           numeric(10,2) not null,
  comissao_valor  numeric(10,2) default 0,
  pix_chave       text,                 -- chave PIX gerada para este pedido
  endereco_entrega jsonb,
  observacoes     text,
  criado_em       timestamptz default now(),
  atualizado_em   timestamptz default now()
);

-- ── Itens do Pedido ────────────────────────────────
create table public.pedido_itens (
  id          uuid default uuid_generate_v4() primary key,
  pedido_id   uuid references public.pedidos(id) on delete cascade,
  produto_id  uuid references public.produtos(id),
  nome        text not null,            -- snapshot do nome no momento da venda
  preco       numeric(10,2) not null,   -- snapshot do preço
  quantidade  int not null,
  subtotal    numeric(10,2) generated always as (preco * quantidade) stored
);

-- ── Histórico de Estoque ───────────────────────────
create table public.estoque_historico (
  id          uuid default uuid_generate_v4() primary key,
  produto_id  uuid references public.produtos(id),
  quantidade_anterior int,
  quantidade_nova     int,
  motivo      text,   -- 'venda', 'ajuste manual', 'compra de estoque', 'devolucao'
  pedido_id   uuid references public.pedidos(id),
  criado_em   timestamptz default now()
);

-- ════════════════════════════════════════
-- FUNÇÕES E TRIGGERS
-- ════════════════════════════════════════

-- Atualiza timestamp automaticamente
create or replace function atualizar_timestamp()
returns trigger as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$ language plpgsql;

create trigger produtos_atualizado_em
  before update on public.produtos
  for each row execute function atualizar_timestamp();

create trigger pedidos_atualizado_em
  before update on public.pedidos
  for each row execute function atualizar_timestamp();

-- Desconta estoque ao confirmar pedido
create or replace function descontar_estoque()
returns trigger as $$
begin
  -- Desconta cada item do pedido
  update public.produtos
  set estoque = estoque - new.quantidade
  where id = new.produto_id;

  -- Registra no histórico
  insert into public.estoque_historico (produto_id, quantidade_anterior, quantidade_nova, motivo, pedido_id)
  select
    new.produto_id,
    estoque + new.quantidade,
    estoque,
    'venda',
    new.pedido_id
  from public.produtos where id = new.produto_id;

  return new;
end;
$$ language plpgsql;

create trigger ao_inserir_item_pedido
  after insert on public.pedido_itens
  for each row execute function descontar_estoque();

-- Cria perfil automaticamente ao cadastrar usuário
create or replace function criar_perfil_usuario()
returns trigger as $$
begin
  insert into public.perfis (id, nome)
  values (new.id, new.raw_user_meta_data->>'nome');
  return new;
end;
$$ language plpgsql security definer;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function criar_perfil_usuario();

-- ════════════════════════════════════════
-- SEGURANÇA (Row Level Security)
-- ════════════════════════════════════════

alter table public.perfis          enable row level security;
alter table public.produtos        enable row level security;
alter table public.categorias      enable row level security;
alter table public.vendedores      enable row level security;
alter table public.pedidos         enable row level security;
alter table public.pedido_itens    enable row level security;
alter table public.estoque_historico enable row level security;

-- Perfis: usuário vê e edita apenas o próprio
create policy "usuario_ve_proprio_perfil" on public.perfis
  for select using (auth.uid() = id);
create policy "usuario_edita_proprio_perfil" on public.perfis
  for update using (auth.uid() = id);

-- Produtos: todos veem, só admin edita
create policy "todos_veem_produtos" on public.produtos
  for select using (ativo = true);
create policy "admin_gerencia_produtos" on public.produtos
  for all using (
    exists (select 1 from public.perfis where id = auth.uid() and is_admin = true)
  );

-- Categorias: todos leem
create policy "todos_veem_categorias" on public.categorias
  for select using (true);

-- Pedidos: cliente vê os próprios, admin vê todos
create policy "cliente_ve_proprios_pedidos" on public.pedidos
  for select using (cliente_id = auth.uid());
create policy "cliente_cria_pedido" on public.pedidos
  for insert with check (cliente_id = auth.uid());
create policy "admin_gerencia_pedidos" on public.pedidos
  for all using (
    exists (select 1 from public.perfis where id = auth.uid() and is_admin = true)
  );

-- Itens de pedido: cliente vê os próprios
create policy "cliente_ve_itens" on public.pedido_itens
  for select using (
    exists (select 1 from public.pedidos where id = pedido_id and cliente_id = auth.uid())
  );
create policy "cliente_cria_itens" on public.pedido_itens
  for insert with check (
    exists (select 1 from public.pedidos where id = pedido_id and cliente_id = auth.uid())
  );
create policy "admin_gerencia_itens" on public.pedido_itens
  for all using (
    exists (select 1 from public.perfis where id = auth.uid() and is_admin = true)
  );

-- Vendedores e histórico: só admin
create policy "admin_vendedores" on public.vendedores
  for all using (
    exists (select 1 from public.perfis where id = auth.uid() and is_admin = true)
  );
create policy "admin_historico" on public.estoque_historico
  for all using (
    exists (select 1 from public.perfis where id = auth.uid() and is_admin = true)
  );

-- ════════════════════════════════════════
-- DADOS INICIAIS DE EXEMPLO
-- ════════════════════════════════════════
insert into public.produtos (nome, descricao, preco, categoria_id, emoji, estoque, estoque_min) values
  ('Anel Sakura',         'Anel delicado em rose gold com detalhe floral inspirado na flor de cerejeira.',           89.90,  1, '💍', 12, 3),
  ('Colar Tsuki',         'Pingente lua crescente banhado a ouro com zircônias cravejadas.',                         129.90, 2, '🌙',  5, 3),
  ('Brinco Hana',         'Brincos com pérola de água doce e acabamento em rose gold.',                              74.90,  3, '🪷',  8, 4),
  ('Pulseira Yuki',       'Pulseira fina com entalhes delicados e brilho suave.',                                    99.90,  4, '✨',  0, 3),
  ('Tornozeleira Hoshi',  'Tornozeleira leve com pingentes de estrela dourada.',                                     59.90,  5, '⭐',  6, 2),
  ('Colar Kaze',          'Gargantilha maximalista banhada a ouro 18k, presença marcante.',                         159.90, 2, '📿',  3, 3);
