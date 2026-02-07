import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { getAuditLogsSchema } from "../schemas/audit-log.schema.js";
import type { Prisma } from "../generated/prisma/client.js";

export async function getAll(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const result = getAuditLogsSchema.safeParse(req.query);

    if (!result.success) {
      res
        .status(400)
        .json({ errors: z.flattenError(result.error).fieldErrors });
      return;
    }

    const { page, limit, entityType } = result.data;

    const where: Prisma.AuditLogWhereInput = {};

    if (entityType) {
      where.entityType = entityType;
    }

    const [data, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          performedBy: { select: { id: true, name: true } },
        },
      }),
      prisma.auditLog.count({ where }),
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
