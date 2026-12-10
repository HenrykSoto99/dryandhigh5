import { describe, expect, it } from "vitest";
import { donationAmounts, donationMetadata, donationSchema, isPaid } from "./donations";

describe("donativos", () => {
  it("ofrece 50, 100, 250 y 500 MXN", () => expect(donationAmounts).toEqual([50, 100, 250, 500]));
  it("permite monto personalizado positivo", () => expect(donationSchema.parse({ amount: 73.25, anonymous: false }).amount).toBe(73.25));
  it("rechaza cero y montos inválidos", () => { for (const amount of [0, -5, NaN, 1.234]) expect(donationSchema.safeParse({ amount, anonymous: false }).success).toBe(false); });
  it("no envía nombre ni correo al donar anónimamente", () => expect(donationMetadata({ amount: 50, anonymous: true, name: "Ana", email: "ana@example.com", message: "Gracias" })).toEqual({ anonymous: true, message: "Gracias" }));
  it("solo confirma PAID, no el retorno ni pagos parciales", () => { expect(isPaid("PAID")).toBe(true); for (const s of ["PENDING", "PARTIAL", "PROCESSING", "success"]) expect(isPaid(s)).toBe(false); });
});