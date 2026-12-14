@AGENTS.md

# ChatGPT clone

Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind 4 + shadcn/ui, TanStack Query,
Drizzle ORM + Neon Postgres. Package manager: bun.

Rules live in `.claude/rules/`. `naming.md` (names and comments) loads when you work in `src/`.

## Code style

- Names say what a thing holds or does: `isStreaming`, `findUserByEmail`, `conversationId`. No `data`, `tmp`, `msg`.
- Comments: `//` only, short, for _why_ not _what_; major sections get a `// ====` banner. No `/** */`.
- Files and folders kebab-case; components PascalCase; hooks `use…`.
- Tables: `createTable` in `src/db/schema/<table>.ts`, one file per table. Details in `.claude/rules/naming.md`.

## Commands

| Task                    | Command                                                   |
| ----------------------- | --------------------------------------------------------- |
| Dev server              | `bun dev`                                                 |
| Build / lint            | `bun run build` / `bun run lint`                          |
| Sync schema to Neon dev | `bun run db:push`                                         |
| Migrations              | `bun run db:generate` then `bun run db:migrate`           |
| Browse data             | `bun run db:studio`                                       |
| Fill dev data           | `bun run db:seed`                                         |

Migrations are generated into `src/db/migrations/`; name them with `bun run db:generate --name <what_changed>`.
Never edit a migration that has already run.

## Server code

- `src/config/env.ts` validates app settings; read config from `env`, not `process.env`
  (exception: `DATABASE_URL` in `src/db/index.ts`, so scripts run without auth variables).
- API routes wrap their handler in `apiHandler` (`src/lib/api/api-handler.ts`) and throw `ApiError`
  for expected failures (`ApiError.notFound(...)`). Success: `NextResponse.json(successBody(data))`.
- Client Components call our API through `apiFetch` (`src/lib/api-client.ts`), which refreshes the
  session and retries on `TOKEN_EXPIRED`.

## Auth (Google, access + refresh tokens)

- Pages: `getCurrentUser()` (redirects to /login) or `findCurrentUser()` (null) from `src/lib/auth/current-user.ts`.
  API routes: `requireUser(request)`. Never trust a user id from the body or the URL.
- `src/proxy.ts` only checks the access token's signature; an expired one goes through
  `GET /api/auth/refresh?next=...`. Public pages are listed in `PUBLIC_PATHS` there.
- Access token: 15 min JWT in the `access_token` cookie. Refresh token: 30 days, `refresh_token`
  cookie sent only to `/api/auth`, rotated on every use, stored as a SHA-256 hash in `sessions`.
