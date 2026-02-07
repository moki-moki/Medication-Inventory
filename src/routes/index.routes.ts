import { Router } from "express";
import medicationRoutes from "./medication.routes.js";
import transactionRoutes from "./transaction.routes.js";
import auditLogRoutes from "./audit-log.routes.js";
import userRoutes from "./user.routes.js";

const router = Router();

router.use("/medications", medicationRoutes);
router.use("/transactions", transactionRoutes);
router.use("/audit-log", auditLogRoutes);
router.use("/users", userRoutes);

export default router;
