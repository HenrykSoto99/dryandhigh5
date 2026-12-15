import { z } from "zod";

export const donationAmounts = [50, 100, 200, 500] as const;
export const MIN_DONATION = 10;
export const MAX_DONATION = 10000;
export const donationSchema = z.object({
  amount: z.number().finite().min(MIN_DONATION, `El monto mínimo es $${MIN_DONATION} MXN.`).max(MAX_DONATION, "El monto máximo es $10,000 MXN.").refine(n => Math.abs(n * 100 - Math.round(n * 100)) < 0.000001, "Usa hasta dos decimales."),
  donorName: z.string().trim().max(100).default(""),
  donorEmail: z.union([z.literal(""), z.string().trim().email("Revisa tu correo.").max(254)]).default(""),
  message: z.string().trim().max(500).default(""),
});
export type Donation = z.infer<typeof donationSchema>;
export type DonationStatus = "pending" | "paid" | "expired" | "failed";
export function isPaid(status: string) { return status === "paid"; }
export function secondsLeft(expiresAt: string, now = Date.now()) { return Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000)); }
