import type { BuildExtraConfigColumns } from "drizzle-orm";
import {
  pgTable,
  type PgColumnBuilderBase,
  type PgTableExtraConfigValue,
} from "drizzle-orm/pg-core";
import type { PgColumnsBuilders } from "drizzle-orm/pg-core/columns/all";

import { id, timestamps } from "./columns";

type BaseColumns = ReturnType<typeof id> & ReturnType<typeof timestamps>;

// pgTable that adds id, createdAt and updatedAt. Columns as an object or as (t) => ({ ... }).
// A table without them (join table): use pgTable.
export function createTable<
  TName extends string,
  TColumns extends Record<string, PgColumnBuilderBase>,
>(
  name: TName,
  columns: TColumns | ((columnTypes: PgColumnsBuilders) => TColumns),
  extraConfig?: (
    table: BuildExtraConfigColumns<TName, BaseColumns & TColumns, "pg">,
  ) => PgTableExtraConfigValue[],
) {
  // explicit generics keep id and timestamps in the inferred types
  return pgTable<TName, BaseColumns & TColumns>(
    name,
    (columnTypes) => ({
      ...id(),
      ...(typeof columns === "function"
        ? (columns as (columnTypes: PgColumnsBuilders) => TColumns)(columnTypes)
        : columns),
      ...timestamps(),
    }),
    extraConfig,
  );
}
