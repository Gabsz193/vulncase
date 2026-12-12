# VulnCase — Gestão de Achados, Riscos e Correções

Protótipo funcional desenvolvido para o **Projeto Integrador: Desenvolvimento de Ferramentas de Segurança Aplicada** (`ICC330` — IComp / UFAM), seguindo a **Trilha 3 — VulnCase**.

## Equipe

| Integrante | Matrícula |
|---|---|
| Abel Severo Rocha | `22401917` |
| Luiz Gabriel Antunes Sena | `22401905` |
| Paulo Victor Fernandes de Melo | `22400653` |
| Pedro Barreto de Souza | `22353233` |
| Ronald Vieira Cardoso da Silva | `22352934` |

## Stack

- **Framework:** Next.js 16 (App Router + TypeScript)
- **Banco de Dados & ORM:** PostgreSQL 16 + **Prisma v7** (`prisma.config.ts` + `@prisma/adapter-pg`), com **fallback automático em memória** quando `DATABASE_URL` não está definida
- **Validação:** **Zod** (schemas compartilhados para projetos, achados e importação de backup)
- **UI:** **Tailwind CSS v4** + **shadcn/ui** com **Radix UI** (`Button`, `Card`, `Badge`, `Table`, `Tabs`, `Dialog`, `Sheet`, `Select`, `Input`, `Textarea`, `Progress`, `Alert`, `Separator`, `Sonner`) + Lucide Icons
- **Ambiente Local:** Docker Compose (`db` + `app` com `prisma db push` e seed automático)

## Funcionalidades

- **Projetos e Ativos:** cadastro completo de aplicações web, APIs, apps móveis e ativos de rede/infra.
- **Gestão de Achados:** tabela filtrável + quadro **Kanban** por status, severidade, responsável, evidências (texto/PoC e print) e painel lateral (`Sheet`) com troca rápida de status.
- **Classificação OWASP Top 10, CWE e CVE:** catálogos padronizados e vinculação às 3 disciplinas do módulo (Segurança de Redes, Aplicações Web e Móveis, Código Seguro).
- **Deduplicação Automática:** detecção em tempo real de achados semelhantes por projeto, título, CWE/OWASP e endpoint.
- **Dashboard & Relatórios:** KPIs, nota de postura (`A`–`F`), resumo executivo automático, exportação em **Markdown (`.md`)**, **PDF (impressão)** e backup/restauração em **JSON**.

## Rodar localmente com Docker Compose

### Desenvolvimento (hot reload com código montado)

```bash
docker compose -f compose.yml -f compose.dev.yml up --build
```

### Produção

```bash
docker compose -f compose.yml -f compose.prod.yml up --build
```

Acesse **http://localhost:3000** — o container sobe o PostgreSQL 16, aplica o schema do Prisma v7 (`prisma db push`), popula o seed inicial e inicia o Next.js automaticamente.

## Rodar em desenvolvimento (fora do Docker)

```bash
cp .env.example .env
docker compose up -d db
npm install
npm run db:push
npm run db:seed
npm run dev
```
