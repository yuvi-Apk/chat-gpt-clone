---
name: db-table
description: Add or change a Drizzle table in this project. Use whenever a file in src/db/schema/ is created or changed, or the user asks for a new table, column or enum. Covers the schema file, its query functions in src/db/queries/, and the migration.
---

# Adding or changing a table

A table is not done until it has its query functions and a migration. Naming rules for tables,
columns, enums and query functions are in `.claude/rules/naming.md`; follow them.

## 1. Schema: `src/db/schema/<table>.ts`

- `createTable` from `../helpers/create-table` (adds `id`, `createdAt`, `updatedAt`). Plain
  `pgTable` only for a join table.
- Foreign keys: `uuid().notNull().references(() => parent.id, { onDelete: "cascade" })`.
- An index for every query the app runs often, columns in the order the query filters then
  sorts: `index().on(table.userId, table.lastMessageAt.desc())`.
- Enums with `pgEnum("<table_singular>_<thing>", [...])` in the table's file, lowercase values.
- Export row types: `Thing` (`$inferSelect`), `NewThing` (`$inferInsert`), and enum value types.
- Add `export * from "./<table>";` to `src/db/schema/index.ts` (alphabetical).

## 2. Queries: `src/db/queries/<table>.ts`

Only the functions the app needs now or obviously next. Usually:

| Function | Returns |
| --- | --- |
| `find<Thing>ById` / `find<Thing>Of<Owner>` | row or `null` (`.limit(1)`, `?? null`) |
| `list<Things>Of<Parent>` | array, ordered the way the index is |
| `create<Thing>(newThing)` | the created row (`.returning()`) |
| `update<Thing>Of<Owner>(id, ownerId, changes)` | updated row or `null` |
| `delete<Thing>Of<Owner>(id, ownerId)` | `boolean` (was a row deleted) |

Rules:

- **Rows that belong to a user take `userId` and filter by it** in the same `where`
  (`and(eq(table.id, thingId), eq(table.userId, userId))`). A route then can't read or change
  someone else's row by guessing an id. `userId` always comes from `requireUser` /
  `getCurrentUser`, never from the request.
- Child rows (e.g. messages of a conversation) are scoped through their parent: the caller
  checks the parent with `find<Parent>Of<User>` first. Say so in a comment.
- `changes` is a `Partial<Pick<NewThing, ...>>` of the columns a user may edit, never the whole
  row (so `userId`, `id` and timestamps can't be overwritten).
- Lists that can grow get a `limit` (default and maximum) and a cursor (`before` date), not
  offset paging.
- Several writes that must happen together: `db.batch([...])` (runs as one transaction). The HTTP
  driver has no `db.transaction()`.
- No business rules here (who may do what, defaults from config); those go in the route or a
  service in `src/lib/`. Queries only talk to the database.
- Imports: `db` from `@/db`, tables and types from `@/db/schema`, operators from `drizzle-orm`.

## 3. Migration

1. `bunx tsc --noEmit`
2. `bun run db:generate --name <what_changed>` (e.g. `add_conversations`, `add_user_locale`).
3. Read the generated SQL. A new `NOT NULL` column without a default fails on a table with rows:
   give it a default, or add it nullable, backfill, then set `NOT NULL`.
4. Tell the user to run `bun run db:migrate`. Never edit a migration that has already run.
