import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, workersTable } from "@workspace/db";
import {
  CreateWorkerBody,
  UpdateWorkerBody,
  UpdateWorkerParams,
  DeleteWorkerParams,
  ListWorkersResponse,
  UpdateWorkerResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/workers", async (req, res): Promise<void> => {
  const workers = await db.select().from(workersTable).orderBy(workersTable.id);
  res.json(ListWorkersResponse.parse(workers.map((w) => ({ ...w, assignedHours: 0 }))));
});

router.post("/workers", async (req, res): Promise<void> => {
  const parsed = CreateWorkerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const data = parsed.data;
  const colors = [
    "#4ade80", "#60a5fa", "#f59e0b", "#f87171",
    "#a78bfa", "#34d399", "#fb923c", "#e879f9",
  ];
  const color = data.color ?? colors[Math.floor(Math.random() * colors.length)];

  const [worker] = await db
    .insert(workersTable)
    .values({ name: data.name, maxHoursPerWeek: data.maxHoursPerWeek, color })
    .returning();

  res.status(201).json({ ...worker, assignedHours: 0 });
});

router.put("/workers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = UpdateWorkerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateWorkerBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [worker] = await db
    .update(workersTable)
    .set(parsed.data)
    .where(eq(workersTable.id, params.data.id))
    .returning();

  if (!worker) {
    res.status(404).json({ error: "Worker not found" });
    return;
  }

  res.json(UpdateWorkerResponse.parse({ ...worker, assignedHours: 0 }));
});

router.delete("/workers/:id", async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const params = DeleteWorkerParams.safeParse({ id: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(workersTable).where(eq(workersTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
