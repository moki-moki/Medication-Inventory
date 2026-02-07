import { z } from "zod";

export const getTransactionsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  type: z.enum(["CHECKOUT", "RETURN", "WASTE"]).optional(),
  medicationId: z.uuid().optional(),
});

export type GetTransactionsQuery = z.infer<typeof getTransactionsSchema>;
