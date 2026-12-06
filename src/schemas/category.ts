import * as z from "zod";

export const addUpdateCategorySchema = z.object({
  Name: z
    .string()
    .trim()
    .min(1, "Description is required")
    .max(200, "Description must not exceed 200 characters"),
  Type: z.union([z.literal(0), z.literal(1)], {
    error: "Type is required",
  }),
  BudgetAmount: z
    .number({
      error: "Budget Amount is required",
    })
    .positive("Budget Amount must be greater than 0")
    .optional(),
});
