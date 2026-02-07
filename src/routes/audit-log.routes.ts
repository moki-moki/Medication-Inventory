import { Router } from "express";
import * as auditLogController from "../controllers/audit-log.controller.js";

const router = Router();

router.get("/", auditLogController.getAll);

export default router;
