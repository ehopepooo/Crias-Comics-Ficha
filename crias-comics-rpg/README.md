# Crias Comics RPG — Ficha Digital & Escudo do Mestre

Aplicação full-stack de ficha digital de super-heróis e **Escudo do Mestre** em tempo real para **Crias Comics RPG**, desenvolvida com **Next.js 15 (App Router)**, **TypeScript (`strict: true`)**, **Tailwind CSS**, **Framer Motion**, **Prisma ORM**, **Supabase (PostgreSQL + Realtime)**, **SWR** e **Zod**.

---

## Principais Funcionalidades

- **Autenticação & Segurança no Backend:**
  - Jogadores entram com **Usuário e Senha** (`bcryptjs` + JWT `HttpOnly` via `jose`) e possuem **estritamente 1 ficha por conta** (garantido por restrição `UNIQUE` em banco e no backend).
  - Conta especial do **Mestre (GM)** autorizada via variável de ambiente `GM_EMAIL`, com acesso exclusivo ao **Escudo do Mestre** (`/gm`) e edição de todas as fichas.
  - Validação de sessão e autorização aplicada no middleware e em todas as rotas de API (`/api/characters/*` e `/api/gm/*`).
- **Sincronização Bidirecional em Tempo Real:**
  - **Supabase Realtime (Postgres Changes)** + **SWR** + auto-save otimista com debounce. Edições do jogador refletem instantaneamente na tela do Mestre e no Escudo do Mestre, e vice-versa, sem recarregar a página.
- **Ficha em 3 Colunas (`Geral`, `Perícias`, `Navegação`):**
  - **Geral:** Foto circular tática com upload, Nome em destaque, Identidade Secreta, Classe (`Sentinela`, `Estrategista`, `Extraordinário`), Nível (`1–20`), grade 2×3 de Atributos (`FOR`, `VEL`, `MEN`, `POD`, `VIG`, `CAR`) com modais descritivos, barras de **PV** (verde) e **PP** (azul), **Defesa** (`20 + VEL + Bônus`), **Iniciativa** (`VEL`), **Deslocamento + Voo**, barra interativa de **Resistência** (sem valor numérico), **5 Pontos de Heroísmo** clicáveis + modal tutorial oficial, e **Nível de Fama** (`0–10`) com categoria automática.
  - **Perícias:** Lista compacta das **22 perícias oficiais** sem rolagem de dados, com modal explicativo por perícia, valor do atributo exibido acima da sigla, seletor de treinamento (`Destreinado`, `Treinado`, `Expert`, `Veterano`), bônus editável e total calculado automaticamente (`Destreinado = 0`, `Treinado = Atributo`, `Expert = Atributo + 3`, `Veterano = Atributo + 5`, `Total = Treinamento + Bônus`).
  - **Navegação:** Alternância limpa entre **Combate** (ataques expansíveis), **Habilidades** (poderes expansíveis) com modal obrigatório de confirmação de exclusão, e **Descrição** (`Anotações`, `Personalidade`, `Aparência`, `Background`, `Objetivo`).

---

## Configuração Passo a Passo (Supabase + Vercel)

### 1. Configurar o Banco no Supabase
1. Crie um novo projeto no [Supabase](https://supabase.com).
2. No painel do Supabase, acesse **SQL Editor → New query**.
3. Copie todo o conteúdo de [`supabase/setup.sql`](./supabase/setup.sql) e clique em **Run**.
   - O script cria todas as tabelas, enums, restrições e ativa o **Supabase Realtime** nas tabelas `Character`, `Skill`, `Attack` e `Ability`.
4. Em **Project Settings → Database**, copie:
   - **Connection Pooling URL (Transaction/PgBouncer)** → `DATABASE_URL`
   - **Direct Connection URL** → `DIRECT_URL`
5. Em **Project Settings → API**, copie:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **service_role secret key** → `SUPABASE_SERVICE_ROLE_KEY`

### 2. Variáveis de Ambiente
Crie um arquivo `.env` na raiz do projeto com base em `.env.example`:

```env
DATABASE_URL="postgresql://..."
DIRECT_URL="postgresql://..."
NEXT_PUBLIC_SUPABASE_URL="https://SEU-PROJETO.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="sua-anon-key"
SUPABASE_SERVICE_ROLE_KEY="sua-service-role-key"
AUTH_SECRET="uma-string-secreta-aleatoria-com-32-ou-mais-caracteres"
GM_EMAIL="mestre@criascomics.rpg"
```

### 3. Executar Localmente
```bash
npm install
npx prisma generate
# Opcional: popular contas de demonstração (Mestre + 2 Heróis)
npm run db:seed
npm run dev
```

Contas criadas pelo `npm run db:seed`:
- **Mestre (GM):** `mestre@criascomics.rpg` (ou `mestre`) / `mestre123`
- **Jogador 1:** `vanguard` / `heroi123`
- **Jogador 2:** `espectro` / `heroi123`

### 4. Deploy na Vercel
1. Suba este repositório no GitHub/GitLab/Bitbucket e importe o projeto na [Vercel](https://vercel.com).
2. Em **Settings → Environment Variables**, adicione todas as variáveis listadas acima (`DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `AUTH_SECRET`, `GM_EMAIL`).
3. O comando de build `npm run vercel-build` (`prisma generate && next build`) já está configurado em `vercel.json`.
4. Clique em **Deploy**.
