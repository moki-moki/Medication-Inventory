import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { createTransactionSchema } from "../schemas/transaction.schema.js";
import { getTransactionsSchema } from "../schemas/transaction-query.schema.js";
import type { Prisma } from "../generated/prisma/client.js";

export async function getAll(req: Request, res: Response, next: NextFunction) {
  try {
    const result = getTransactionsSchema.safeParse(req.query);

    if (!result.success) {
      res
        .status(400)
        .json({ errors: z.flattenError(result.error).fieldErrors });
      return;
    }

    const { page, limit, type, medicationId } = result.data;

    const where: Prisma.TransactionWhereInput = {};

    if (type) {
      where.type = type;
    }

    if (medicationId) {
      where.medicationId = medicationId;
    }

    const [data, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          medication: true,
          nurse: { select: { id: true, name: true } },
          witness: { select: { id: true, name: true } },
        },
      }),
      prisma.transaction.count({ where }),
    ]);

    res.json({
      data,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const result = createTransactionSchema.safeParse(req.body);

    if (!result.success) {
      res
        .status(400)
        .json({ errors: z.flattenError(result.error).fieldErrors });
      return;
    }

    const { type, notes, medicationId, nurseId, witnessId } = result.data;
    const quantity = result.data.quantity ?? 0;

    const [medication, nurse, witness] = await Promise.all([
      prisma.medication.findUnique({ where: { id: medicationId } }),
      prisma.user.findUnique({ where: { id: nurseId } }),
      prisma.user.findUnique({ where: { id: witnessId } }),
    ]);

    if (!medication) {
      res.status(404).json({ error: "Medication not found" });
      return;
    }

    if (!nurse) {
      res.status(404).json({ error: "Nurse not found" });
      return;
    }

    if (nurse.role !== "NURSE") {
      res.status(400).json({ error: "nurseId must belong to a user with the NURSE role" });
      return;
    }

    if (!witness) {
      res.status(404).json({ error: "Witness not found" });
      return;
    }

    if (witness.role !== "WITNESS") {
      res.status(400).json({ error: "witnessId must belong to a user with the WITNESS role" });
      return;
    }

    if (type === "CHECKOUT" && medication.stockQty < quantity) {
      res.status(400).json({ error: "Insufficient stock" });
      return;
    }

    const stockDelta =
      type === "CHECKOUT" ? -quantity : type === "RETURN" ? quantity : 0;

    const transaction = await prisma.$transaction(async (tx) => {
      const created = await tx.transaction.create({
        data: { type, quantity, notes, medicationId, nurseId, witnessId },
        include: {
          medication: true,
          nurse: { select: { id: true, name: true } },
          witness: { select: { id: true, name: true } },
        },
      });

      if (stockDelta !== 0) {
        await tx.medication.update({
          where: { id: medicationId },
          data: { stockQty: { increment: stockDelta } },
        });
      }

      await tx.auditLog.create({
        data: {
          action: type,
          entityType: "Transaction",
          entityId: created.id,
          performedById: nurseId,
          details: { type, quantity, notes, medicationId, witnessId },
        },
      });

      return created;
    });

    res.status(201).json({ data: transaction });
  } catch (err) {
    next(err);
  }
}
