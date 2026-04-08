import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { db, requirementsTable } from "@workspace/db";
import {
  UpsertRequirementBody,
  ListRequirementsResponse,
  UpsertRequirementResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/requirements", async (req, res): Promise<void> => {
  const reqs = await db.select().from(requirementsTable).orderBy(requirementsTable.taskId, requirementsTable.dayOfWeek);
  res.json(ListRequirementsResponse.parse(reqs));
});

router.post("/requirements", async (req, res): Promise<void> => {
  const parsed = UpsertRequirementBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { taskId, dayOfWeek, workersNeeded } = parsed.data;

  const existing = await db
    .select()
    .from(requirementsTable)
    .where(and(eq(requirementsTable.taskId, taskId), eq(requirementsTable.dayOfWeek, dayOfWeek)));

  let result;
  if (existing.length > 0) {
    const [updated] = await db
      .update(requirementsTable)
      .set({ workersNeeded })
      .where(eq(requirementsTable.id, existing[0].id))
      .returning();
    result = updated;
  } else {
    const [created] = await db
      .insert(requirementsTable)
      .values({ taskId, dayOfWeek, workersNeeded })
      .returning();
    result = created;
  }

  res.json(UpsertRequirementResponse.parse(result));
});

export default router;
