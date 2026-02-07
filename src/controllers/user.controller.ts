import type { Request, Response, NextFunction } from "express";
import { prisma } from "../lib/prisma.js";

export async function getAll(_req: Request, res: Response, next: NextFunction) {
  try {
    const data = await prisma.user.findMany({
      select: { id: true, name: true, email: true, role: true },
      orderBy: { name: "asc" },
    });

    res.json({ data });
  } catch (err) {
    next(err);
  }
}
