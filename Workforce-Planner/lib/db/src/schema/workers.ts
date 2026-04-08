import { pgTable, text, serial, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const workersTable = pgTable("workers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  maxHoursPerWeek: integer("max_hours_per_week").notNull().default(40),
  color: text("color").notNull().default("#4ade80"),
});

export const insertWorkerSchema = createInsertSchema(workersTable).omit({ id: true });
export type InsertWorker = z.infer<typeof insertWorkerSchema>;
export type Worker = typeof workersTable.$inferSelect;
