# 🌸 YUME SEMIJOIAS — Guia de Publicação
## Para o desenvolvedor

---

## VISÃO GERAL DO PROJETO

**Stack utilizada:**
- **Next.js 14** (App Router) — framework React moderno
- **Supabase** — banco de dados PostgreSQL + autenticação
- **Tailwind CSS** — estilização
- **Vercel** — hospedagem (gratuita)

**Estrutura de páginas:**
```
/                    → Página inicial (hero + destaques)
/loja                → Catálogo completo com filtros
/produto/[id]        → Página individual do produto
/carrinho            → Carrinho de compras
/checkout            → Finalização + geração de PIX
/conta/login         → Login
/conta/cadastro      → Cadastro de cliente
/conta/pedidos       → Pedidos do cliente logado
/admin               → Painel administrativo (só admin)
```

---

## PASSO 1 — Configurar o Supabase (banco de dados)

1. Acesse **https://supabase.com** e crie uma conta gratuita
2. Clique em **"New Project"** e escolha um nome (ex: yume-semijoias)
3. Aguarde o projeto ser criado (~2 min)
4. Vá em **SQL Editor → New Query**
5. Cole todo o conteúdo do arquivo `supabase/schema.sql` e clique em **Run**
6. O banco estará configurado com tabelas, regras de segurança e dados de exemplo

**Pegar as credenciais:**
- Vá em **Settings → API**
- Copie o **Project URL** e a **anon public key**

---

## PASSO 2 — Configurar as variáveis de ambiente

1. Copie o arquivo `.env.example` e renomeie para `.env.local`
2. Preencha com suas informações:

```env
NEXT_PUBLIC_SUPABASE_URL=https://SEU_PROJETO.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua_chave_aqui

NEXT_PUBLIC_PIX_CHAVE=seu_cpf_ou_email_pix
NEXT_PUBLIC_PIX_NOME=Yume Semijoias
NEXT_PUBLIC_PIX_CIDADE=Sua Cidade
```

---

## PASSO 3 — Definir o usuário admin

1. Publique o site ou rode localmente
2. Acesse `/conta/cadastro` e crie uma conta com o e-mail do admin
3. No Supabase, vá em **Table Editor → perfis**
4. Encontre o registro do seu e-mail e mude `is_admin` para `true`
5. Agora o link `/admin` estará acessível para essa conta

---

## PASSO 4 — Rodar localmente (para testar)

### Opção A: Com Docker (recomendado)

**Pré-requisitos:** Docker Desktop deve estar instalado

```bash
# Garantir que o .env.local está preenchido
cat .env.local

# Iniciar os containers
docker-compose up --build

# Abrir no navegador
http://localhost:3000
```

**Para parar o servidor:**
```bash
docker-compose down
```

### Opção B: Sem Docker (npm local)

```bash
# Instalar dependências
npm install

# Rodar em modo de desenvolvimento
npm run dev

# Abrir no navegador
http://localhost:3000
```

---

## PASSO 5 — Publicar na Vercel (hospedagem gratuita)

1. Crie uma conta em **https://vercel.com** (pode entrar com GitHub)
2. Faça upload do projeto no GitHub (ou use Vercel CLI)
3. Na Vercel, clique em **"Add New Project"** e selecione o repositório
4. Em **"Environment Variables"**, adicione todas as variáveis do `.env.local`
5. Clique em **Deploy** — em ~2 minutos o site estará no ar!
6. Você receberá um link como `https://yume-semijoias.vercel.app`

**Domínio personalizado (opcional):**
- Na Vercel: Settings → Domains → adicione `yumesemijoias.com.br`
- Configure o DNS do domínio conforme instruções da Vercel

---

## PASSO 6 — Fotos dos produtos

Para adicionar fotos reais dos produtos:
1. No painel admin (`/admin`), edite o produto
2. Cole a URL da imagem no campo **"URL da Foto"**

**Opção recomendada (gratuita):** Cloudinary
- Crie conta em https://cloudinary.com
- Faça upload das fotos e copie a URL gerada

---

## FUNCIONALIDADES INCLUÍDAS

### Loja Pública
- ✅ Página inicial com hero, destaques e garantias
- ✅ Catálogo com filtros por categoria e busca
- ✅ Página individual de produto (fotos, descrição, estoque)
- ✅ Carrinho persistente (localStorage)
- ✅ Checkout com endereço de entrega
- ✅ Geração de código PIX Copia e Cola (padrão EMV/BR Code)
- ✅ Cadastro e login de clientes
- ✅ Histórico de pedidos do cliente

### Painel Admin (/admin)
- ✅ Dashboard com receita, pedidos, alertas de estoque
- ✅ CRUD de produtos (criar, editar, excluir)
- ✅ Controle de estoque unificado (online + presencial)
- ✅ Gestão de pedidos com atualização de status
- ✅ Cadastro de vendedores com comissão
- ✅ Relatório de vendas por canal

---

## ARQUIVOS IMPORTANTES

| Arquivo | Descrição |
|---|---|
| `supabase/schema.sql` | Execute primeiro no Supabase |
| `.env.example` | Template das variáveis de ambiente |
| `lib/supabase.ts` | Cliente do banco + tipos TypeScript |
| `lib/pix.ts` | Gerador de PIX (padrão brasileiro) |
| `app/globals.css` | Estilos globais + fontes |
| `tailwind.config.js` | Cores da identidade visual Yume |

---

## DÚVIDAS FREQUENTES

**O site não abre localmente?**
→ Verifique se o `.env.local` está preenchido corretamente e rode `npm install` novamente.

**O painel admin não aparece?**
→ Certifique-se de que `is_admin = true` na tabela `perfis` do Supabase.

**O PIX não está funcionando?**
→ Verifique a chave PIX no `.env.local`. O gerador segue o padrão EMV do Banco Central.

**Como adicionar frete?**
→ Integração com Melhor Envio ou Correios pode ser adicionada no checkout. Solicite ao desenvolvedor.

---

*Yume Semijoias · Desenvolvido com Next.js + Supabase*
