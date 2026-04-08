import { pgTable, serial, integer, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { tasksTable } from "./tasks";

export const requirementsTable = pgTable(
  "requirements",
  {
    id: serial("id").primaryKey(),
    taskId: integer("task_id")
      .notNull()
      .references(() => tasksTable.id, { onDelete: "cascade" }),
    dayOfWeek: integer("day_of_week").notNull(),
    workersNeeded: integer("workers_needed").notNull().default(1),
  },
  (t) => [unique().on(t.taskId, t.dayOfWeek)]
);

export const insertRequirementSchema = createInsertSchema(requirementsTable).omit({ id: true });
export type InsertRequirement = z.infer<typeof insertRequirementSchema>;
export type Requirement = typeof requirementsTable.$inferSelect;
