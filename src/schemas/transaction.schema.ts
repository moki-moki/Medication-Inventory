import { z } from "zod";

export const createTransactionSchema = z
  .object({
    type: z.enum(["CHECKOUT", "RETURN", "WASTE"]),
    quantity: z.number().int().min(1).optional(),
    notes: z.string().optional(),
    medicationId: z.uuid(),
    nurseId: z.uuid(),
    witnessId: z.uuid(),
  })
  .refine((data) => data.nurseId !== data.witnessId, {
    message: "Witness must be different from the nurse",
    path: ["witnessId"],
  })
  .refine(
    (data) =>
      data.type !== "WASTE" || (data.notes && data.notes.trim().length > 0),
    {
      message: "Notes are required for WASTE transactions",
      path: ["notes"],
    },
  )
  .refine(
    (data) =>
      data.type === "WASTE" || (data.quantity !== undefined && data.quantity >= 1),
    {
      message: "Quantity is required for CHECKOUT and RETURN transactions",
      path: ["quantity"],
    },
  );

export type CreateTransactionBody = z.infer<typeof createTransactionSchema>;
