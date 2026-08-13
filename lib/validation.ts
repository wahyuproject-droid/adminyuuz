import { z } from "zod";

export const productSchema = z.object({
  id: z.string().uuid().optional(),
  expectedUpdatedAt: z.string().datetime().optional(),
  name: z.string().trim().min(2).max(140),
  slug: z.string().trim().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().min(10).max(5000),
  categoryId: z.string().uuid().nullable().optional(),
  price: z.coerce.number().min(0).max(999999999999),
  discountPrice: z.union([z.coerce.number().min(0), z.literal("")]).optional(),
  lowStockThreshold: z.coerce.number().int().min(0).max(99999),
  activeDays: z.union([z.coerce.number().int().min(1), z.literal("")]).optional(),
  isActive: z.coerce.boolean(),
});

export const orderUpdateSchema = z.object({
  orderId: z.string().uuid(),
  status: z.enum(["MENUNGGU_PEMBAYARAN", "DIBAYAR", "DIPROSES", "SELESAI", "DIBATALKAN", "KEDALUWARSA", "DIREFUND"]),
  note: z.string().trim().max(1000).optional(),
});

export const customerUpdateSchema = z.object({
  customerId: z.string().uuid(),
  blocked: z.boolean(),
  note: z.string().trim().max(2000).optional(),
});
