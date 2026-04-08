import { Router, type IRouter } from "express";
import healthRouter from "./health";
import workersRouter from "./workers";
import tasksRouter from "./tasks";
import requirementsRouter from "./requirements";
import schedulesRouter from "./schedules";

const router: IRouter = Router();

router.use(healthRouter);
router.use(workersRouter);
router.use(tasksRouter);
router.use(requirementsRouter);
router.use(schedulesRouter);

export default router;
