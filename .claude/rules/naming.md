---
paths:
  - "src/**"
  - "drizzle.config.ts"
---

# Naming and comments

A reader should know what a name holds or does without opening another file. When a name needs
a comment to explain it, rename it instead.

## Code: variables, functions, components

- **Say what it is, with the unit or kind when it matters.** `conversationId`, `expiresAt`,
  `sizeBytes`, `maxTokens`, `streamTimeoutMs`. Not `data`, `obj`, `tmp`, `val`, `res2`, `x`.
- **Booleans read as a yes/no question**: `isStreaming`, `isPinned`, `hasAccess`, `canRegenerate`.
  Not `streaming`, `pinned`, `flag`, `status` (for a boolean).
- **Functions start with a verb and say the result or the effect**:
  `findUserByEmail`, `listConversationsOfUser`, `countMessagesInConversation`, `renameConversation`.
  Not `handle`, `process`, `doIt`, `check`, `getData`.
  - `find…` may return null, `get…` throws when missing, `list…` returns many, `count…` a number,
    `is…` / `has…` / `can…` a boolean, `create…` / `update…` / `delete…` change data.
  - Event handlers are the exception: `handleSubmit`, `onSendMessage`.
- **Ids name their target**: `userId`, `conversationId`, `messageId`. Never a bare `id` when two kinds
  of id are in scope.
- **Collections are plural**: `messages`, `conversations`. A map says both sides: `conversationIdToTitle`.
- **No abbreviations** except well-known ones (`id`, `url`, `api`, `db`, `ui`, `ai`, `jwt`).
  `conversation`, not `conv`; `message`, not `msg`; `button`, not `btn`.
- **Same thing, same name everywhere**: if the column is `title`, the Zod field, the form field and
  the variable are `title` too.
- **React**: components PascalCase (`ChatSidebar`), hooks start with `use` (`useConversations`),
  props types `<Component>Props` (`ChatSidebarProps`).
- **Files and folders**: kebab-case (`chat-sidebar.tsx`, `create-table.ts`). Types and classes:
  PascalCase. Constants: UPPER_SNAKE_CASE (`MAX_MESSAGE_LENGTH`).

## Database (Drizzle)

- **Tables are created with `createTable`** from `src/db/helpers/create-table.ts`, which adds `id`,
  `createdAt` and `updatedAt`. Use plain `pgTable` only for a table without them (a join table).
- **One file per table** in `src/db/schema/`, named after the table (`conversations.ts`), and re-exported
  from `src/db/schema/index.ts`.
- **Table names are short and plain**: the table variable is plural camelCase, the SQL name plural
  snake_case: `users` / `"users"`, `conversations` / `"conversations"`, `chatMessages` / `"chat_messages"`.
  Prefix only when the word alone is ambiguous.
- **Columns are camelCase in TypeScript.** `casing: "snake_case"` (in `drizzle.config.ts` and `src/db/index.ts`)
  turns them into snake_case in Postgres, so never pass a column name string: `createdAt: timestamp()`,
  not `timestamp("created_at")`.
- **Foreign keys are `<relation>Id`** (`userId`, `conversationId`). With two links to the same table,
  say the role: `createdByUserId`, `sharedWithUserId`.
- **Timestamps end in `At`** (`archivedAt`), **booleans start with `is` / `has` / `can`** (`isPinned`),
  **counters say what they count** (`messageCount`, not `count`).
- **Enums start with their table's singular name**: `messageRole`, `conversationVisibility`. Never a
  bare `status` or `role`.
- **Row types** sit under the table: `User = typeof users.$inferSelect`,
  `NewUser = typeof users.$inferInsert`.
- **Query functions** live in `src/db/queries/<table>.ts` and follow the verb rules above.

## Comments

A good name needs no comment. Write one only for what the code can't say: a reason, a rule, a unit.

- **Only `//`.** No `/** */` or `/* */`.
- **Short and sweet.** One line when possible; fragments are fine: `// lowercase`, `// null = no limit`.
  No filler ("This function is used to…"), and don't restate the name.
- **Where:** above a function, component or table when its job isn't obvious; at the end of a line for
  a 1–3 word note; inside a function only for _why_, never _what_.
- **Major sections** (long files) get an `====` banner:

  ```ts
  // ===========================================================================
  // Conversations
  // ===========================================================================
  ```

- No commented-out code, no TODO without a reason.
