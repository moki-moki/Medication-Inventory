import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { getMedicationsSchema } from "../schemas/medication.schema.js";
import type { Prisma } from "../generated/prisma/client.js";

export async function getById(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const { id } = req.params;

    const idResult = z.uuid().safeParse(id);
    if (!idResult.success) {
      res.status(400).json({ error: "Invalid medication ID format" });
      return;
    }

    const medication = await prisma.medication.findUnique({
      where: { id },
      include: {
        transactions: {
          orderBy: { createdAt: "desc" },
          include: {
            nurse: { select: { id: true, name: true } },
            witness: { select: { id: true, name: true } },
          },
        },
      },
    });

    if (!medication) {
      res.status(404).json({ error: "Medication not found" });
      return;
    }

    res.json({ data: medication });
  } catch (err) {
    next(err);
  }
}

export async function getAll(req: Request, res: Response, next: NextFunction) {
  try {
    const result = getMedicationsSchema.safeParse(req.query);

    if (!result.success) {
      res
        .status(400)
        .json({ errors: z.flattenError(result.error).fieldErrors });
      return;
    }

    const { page, limit, schedule, search, sortBy, order } = result.data;

    const where: Prisma.MedicationWhereInput = {};

    if (schedule) {
      where.schedule = schedule;
    }

    if (search) {
      where.name = { contains: search, mode: "insensitive" };
    }

    const [data, total] = await Promise.all([
      prisma.medication.findMany({
        where,
        orderBy: { [sortBy]: order },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.medication.count({ where }),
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
