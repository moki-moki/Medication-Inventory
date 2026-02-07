import { Router } from "express";
import * as medicationController from "../controllers/medication.controller.js";

const router = Router();

router.get("/", medicationController.getAll);
router.get("/:id", medicationController.getById);

export default router;
