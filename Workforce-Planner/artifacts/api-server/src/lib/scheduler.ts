import type { Worker } from "@workspace/db";
import type { Task } from "@workspace/db";

export interface RequirementRow {
  taskId: number;
  dayOfWeek: number;
  workersNeeded: number;
}

export interface ScheduleEntryInput {
  workerId: number;
  workerName: string;
  taskId: number;
  taskName: string;
  dayOfWeek: number;
}

export interface WorkerHoursSummary {
  workerId: number;
  workerName: string;
  assignedHours: number;
  maxHours: number;
  percentage: number;
}

export interface ScheduleResult {
  entries: ScheduleEntryInput[];
  workerHours: WorkerHoursSummary[];
  warnings: string[];
  generatedAt: string;
}

export function generateSchedule(
  workers: Worker[],
  tasks: Task[],
  requirements: RequirementRow[]
): ScheduleResult {
  const entries: ScheduleEntryInput[] = [];
  const warnings: string[] = [];

  const workerHoursMap = new Map<number, number>();
  for (const w of workers) {
    workerHoursMap.set(w.id, 0);
  }

  const taskMap = new Map<number, Task>();
  for (const t of tasks) {
    taskMap.set(t.id, t);
  }

  const sortedRequirements = [...requirements].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.taskId - b.taskId
  );

  for (const req of sortedRequirements) {
    if (req.workersNeeded === 0) continue;

    const task = taskMap.get(req.taskId);
    if (!task) {
      warnings.push(
        `Task ${req.taskId} not found, skipping day ${req.dayOfWeek}`
      );
      continue;
    }

    const alreadyAssignedOnDay = new Set<number>(
      entries
        .filter((e) => e.dayOfWeek === req.dayOfWeek)
        .map((e) => e.workerId)
    );

    const availableWorkers = workers
      .filter((w) => {
        const usedHours = workerHoursMap.get(w.id) ?? 0;
        const remaining = w.maxHoursPerWeek - usedHours;
        return !alreadyAssignedOnDay.has(w.id) && remaining >= task.hoursPerShift;
      })
      .sort((a, b) => {
        const aUsed = workerHoursMap.get(a.id) ?? 0;
        const bUsed = workerHoursMap.get(b.id) ?? 0;
        const aRatio = aUsed / a.maxHoursPerWeek;
        const bRatio = bUsed / b.maxHoursPerWeek;
        return aRatio - bRatio;
      });

    const assigned: Worker[] = [];
    for (const worker of availableWorkers) {
      if (assigned.length >= req.workersNeeded) break;
      assigned.push(worker);
    }

    for (const worker of assigned) {
      entries.push({
        workerId: worker.id,
        workerName: worker.name,
        taskId: task.id,
        taskName: task.name,
        dayOfWeek: req.dayOfWeek,
      });
      const prev = workerHoursMap.get(worker.id) ?? 0;
      workerHoursMap.set(worker.id, prev + task.hoursPerShift);
    }

    if (assigned.length < req.workersNeeded) {
      const dayNames = ["Lun", "Mar", "Mer", "Gio", "Ven", "Sab", "Dom"];
      const shortfall = req.workersNeeded - assigned.length;
      warnings.push(
        `${dayNames[req.dayOfWeek]} - ${task.name}: mancano ${shortfall} operai (disponibili ${assigned.length}/${req.workersNeeded})`
      );
    }
  }

  const workerHours: WorkerHoursSummary[] = workers.map((w) => {
    const assigned = workerHoursMap.get(w.id) ?? 0;
    return {
      workerId: w.id,
      workerName: w.name,
      assignedHours: assigned,
      maxHours: w.maxHoursPerWeek,
      percentage: w.maxHoursPerWeek > 0 ? Math.round((assigned / w.maxHoursPerWeek) * 100) : 0,
    };
  });

  return {
    entries,
    workerHours,
    warnings,
    generatedAt: new Date().toISOString(),
  };
}
