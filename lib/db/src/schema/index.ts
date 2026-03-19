import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";

export const generatedContentTable = sqliteTable(
  "generated_content",
  {
    id: text("id").primaryKey(),
    channelId: text("channel_id").notNull(),
    contentType: text("content_type").notNull(),
    data: text("data").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    index("idx_type").on(table.contentType),
    index("idx_channel").on(table.channelId),
    index("idx_type_channel").on(table.contentType, table.channelId),
  ],
);

export type GeneratedContent = typeof generatedContentTable.$inferSelect;
export type InsertGeneratedContent = typeof generatedContentTable.$inferInsert;
