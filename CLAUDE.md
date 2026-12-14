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
