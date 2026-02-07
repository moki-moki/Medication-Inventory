import { Router } from "express";
import * as transactionController from "../controllers/transaction.controller.js";

const router = Router();

router.get("/", transactionController.getAll);
router.post("/", transactionController.create);

export default router;
