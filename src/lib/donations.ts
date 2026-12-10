import { z } from "zod";

export const donationAmounts = [50, 100, 250, 500] as const;
export const donationSchema = z.object({
  amount: z.number().finite().positive("Escribe un monto mayor a cero.").refine(n => Math.abs(n * 100 - Math.round(n * 100)) < 0.000001, "Usa hasta dos decimales."),
  anonymous: z.boolean(),
  name: z.string().trim().max(100).default(""),
  email: z.union([z.literal(""), z.string().trim().email("Revisa tu correo.").max(254)]).default(""),
  message: z.string().trim().max(500).default(""),
});
export type Donation = z.infer<typeof donationSchema>;
export function donationMetadata(input: Donation) {
  return { anonymous: input.anonymous, message: input.message, ...(input.anonymous ? {} : { donorName: input.name, donorEmail: input.email }) };
}
export function isPaid(status: string) { return status === "PAID"; }