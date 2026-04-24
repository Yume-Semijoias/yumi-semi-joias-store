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

