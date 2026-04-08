import { Router, type IRouter } from "express";
import { db, workersTable, tasksTable, requirementsTable, scheduleEntriesTable } from "@workspace/db";
import {
  SaveScheduleBody,
  GenerateScheduleResponse,
  GetScheduleResponse,
  SaveScheduleResponse,
  ExportScheduleResponse,
  GetStatsResponse,
} from "@workspace/api-zod";
import { generateSchedule } from "../lib/scheduler";

const router: IRouter = Router();

function getWeekLabel(): string {
  const now = new Date();
  const startOfWeek = new Date(now);
  const day = now.getDay();
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  startOfWeek.setDate(diff);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  const fmt = (d: Date) =>
    `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  return `${fmt(startOfWeek)} - ${fmt(endOfWeek)}`;
}

router.post("/schedules/generate", async (req, res): Promise<void> => {
  const workers = await db.select().from(workersTable);
  const tasks = await db.select().from(tasksTable);
  const requirements = await db.select().from(requirementsTable);

  const result = generateSchedule(workers, tasks, requirements);
  const weekLabel = getWeekLabel();

  await db.delete(scheduleEntriesTable);
  if (result.entries.length > 0) {
    await db.insert(scheduleEntriesTable).values(
      result.entries.map((e) => ({
        workerId: e.workerId,
        taskId: e.taskId,
        dayOfWeek: e.dayOfWeek,
        weekLabel,
      }))
    );
  }

  res.json(GenerateScheduleResponse.parse({ ...result }));
});

router.get("/schedules", async (req, res): Promise<void> => {
  const rows = await db.select().from(scheduleEntriesTable);
  const workers = await db.select().from(workersTable);
  const tasks = await db.select().from(tasksTable);

  const workerMap = new Map(workers.map((w) => [w.id, w]));
  const taskMap = new Map(tasks.map((t) => [t.id, t]));

  const entries = rows.map((r) => ({
    workerId: r.workerId,
    workerName: workerMap.get(r.workerId)?.name ?? "Unknown",
    taskId: r.taskId,
    taskName: taskMap.get(r.taskId)?.name ?? "Unknown",
    dayOfWeek: r.dayOfWeek,
  }));

  const workerHoursMap = new Map<number, number>();
  for (const entry of entries) {
    const task = taskMap.get(entry.taskId);
    const hours = task?.hoursPerShift ?? 8;
    workerHoursMap.set(entry.workerId, (workerHoursMap.get(entry.workerId) ?? 0) + hours);
  }

  const workerHours = workers.map((w) => {
    const assigned = workerHoursMap.get(w.id) ?? 0;
    return {
      workerId: w.id,
      workerName: w.name,
      assignedHours: assigned,
      maxHours: w.maxHoursPerWeek,
      percentage: w.maxHoursPerWeek > 0 ? Math.round((assigned / w.maxHoursPerWeek) * 100) : 0,
    };
  });

  res.json(
    GetScheduleResponse.parse({
      entries,
      workerHours,
      warnings: [],
      generatedAt: rows[0]?.generatedAt?.toISOString() ?? new Date().toISOString(),
    })
  );
});

router.post("/schedules", async (req, res): Promise<void> => {
  const parsed = SaveScheduleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const workers = await db.select().from(workersTable);
  const tasks = await db.select().from(tasksTable);
  const workerMap = new Map(workers.map((w) => [w.id, w]));
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const weekLabel = getWeekLabel();

  await db.delete(scheduleEntriesTable);
  if (parsed.data.entries.length > 0) {
    await db.insert(scheduleEntriesTable).values(
      parsed.data.entries.map((e) => ({
        workerId: e.workerId,
        taskId: e.taskId,
        dayOfWeek: e.dayOfWeek,
        weekLabel,
      }))
    );
  }

  const entries = parsed.data.entries.map((e) => ({
    workerId: e.workerId,
    workerName: workerMap.get(e.workerId)?.name ?? e.workerName,
    taskId: e.taskId,
    taskName: taskMap.get(e.taskId)?.name ?? e.taskName,
    dayOfWeek: e.dayOfWeek,
  }));

  const workerHoursMap = new Map<number, number>();
  for (const entry of entries) {
    const task = taskMap.get(entry.taskId);
    const hours = task?.hoursPerShift ?? 8;
    workerHoursMap.set(entry.workerId, (workerHoursMap.get(entry.workerId) ?? 0) + hours);
  }

  const workerHours = workers.map((w) => {
    const assigned = workerHoursMap.get(w.id) ?? 0;
    return {
      workerId: w.id,
      workerName: w.name,
      assignedHours: assigned,
      maxHours: w.maxHoursPerWeek,
      percentage: w.maxHoursPerWeek > 0 ? Math.round((assigned / w.maxHoursPerWeek) * 100) : 0,
    };
  });

  res.json(
    SaveScheduleResponse.parse({
      entries,
      workerHours,
      warnings: [],
      generatedAt: new Date().toISOString(),
    })
  );
});

router.get("/schedules/export", async (req, res): Promise<void> => {
  const rows = await db.select().from(scheduleEntriesTable);
  const workers = await db.select().from(workersTable);
  const tasks = await db.select().from(tasksTable);

  const workerMap = new Map(workers.map((w) => [w.id, w]));
  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const weekLabel = rows[0]?.weekLabel ?? getWeekLabel();
  const dayNames = ["Lunedi", "Martedi", "Mercoledi", "Giovedi", "Venerdi", "Sabato", "Domenica"];

  let text = `*TURNI SETTIMANALI VIVAIO*\n`;
  text += `Settimana: ${weekLabel}\n\n`;

  if (rows.length === 0) {
    text += "_Nessun turno pianificato._";
  } else {
    const byDay = new Map<number, typeof rows>();
    for (const r of rows) {
      if (!byDay.has(r.dayOfWeek)) byDay.set(r.dayOfWeek, []);
      byDay.get(r.dayOfWeek)!.push(r);
    }

    const sortedDays = Array.from(byDay.keys()).sort();
    for (const day of sortedDays) {
      const dayEntries = byDay.get(day)!;
      text += `*${dayNames[day]}*\n`;

      const byTask = new Map<number, typeof dayEntries>();
      for (const e of dayEntries) {
        if (!byTask.has(e.taskId)) byTask.set(e.taskId, []);
        byTask.get(e.taskId)!.push(e);
      }

      for (const [taskId, taskEntries] of byTask) {
        const taskName = taskMap.get(taskId)?.name ?? "Task";
        const workerNames = taskEntries.map((e) => workerMap.get(e.workerId)?.name ?? "?").join(", ");
        text += `  - ${taskName}: ${workerNames}\n`;
      }
      text += "\n";
    }
  }

  res.json(ExportScheduleResponse.parse({ text, weekLabel }));
});

router.get("/stats", async (req, res): Promise<void> => {
  const workers = await db.select().from(workersTable);
  const tasks = await db.select().from(tasksTable);
  const requirements = await db.select().from(requirementsTable);
  const entries = await db.select().from(scheduleEntriesTable);

  const totalRequired = requirements.reduce((sum, r) => sum + r.workersNeeded, 0);
  const coverageRate = totalRequired > 0 ? Math.round((entries.length / totalRequired) * 100) : 0;

  const taskMap = new Map(tasks.map((t) => [t.id, t]));
  const workerHoursMap = new Map<number, number>();
  for (const entry of entries) {
    const task = taskMap.get(entry.taskId);
    const hours = task?.hoursPerShift ?? 8;
    workerHoursMap.set(entry.workerId, (workerHoursMap.get(entry.workerId) ?? 0) + hours);
  }

  const totalMaxHours = workers.reduce((sum, w) => sum + w.maxHoursPerWeek, 0);
  const totalAssignedHours = Array.from(workerHoursMap.values()).reduce((a, b) => a + b, 0);
  const workerUtilization = totalMaxHours > 0 ? Math.round((totalAssignedHours / totalMaxHours) * 100) : 0;

  res.json(
    GetStatsResponse.parse({
      totalWorkers: workers.length,
      totalTasks: tasks.length,
      totalShiftsPlanned: entries.length,
      coverageRate,
      workerUtilization,
    })
  );
});

export default router;
