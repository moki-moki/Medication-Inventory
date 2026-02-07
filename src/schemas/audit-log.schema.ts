import { z } from "zod";

export const getAuditLogsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  entityType: z.string().optional(),
});

export type GetAuditLogsQuery = z.infer<typeof getAuditLogsSchema>;
