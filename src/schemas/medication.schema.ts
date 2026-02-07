import { z } from "zod";

export const getMedicationsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  schedule: z.enum(["II", "III", "IV", "V"]).optional(),
  search: z.string().optional(),
  sortBy: z
    .enum(["name", "schedule", "stockQty", "createdAt"])
    .default("createdAt"),
  order: z.enum(["asc", "desc"]).default("desc"),
});

export type GetMedicationsQuery = z.infer<typeof getMedicationsSchema>;
