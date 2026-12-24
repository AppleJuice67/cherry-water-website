import { describe, expect, it } from "vitest"

import { deliveryNote, formatPrice } from "./prices"

const products = (pickup: number, delivery: number) => [
  { id: "pickup", name: "", description: "", price: pickup },
  { id: "delivery", name: "", description: "", price: delivery },
]

describe("formatPrice", () => {
  it("only shows centavos when there are some", () => {
    expect([30, 32.5, 1500].map(formatPrice)).toEqual(["₱30", "₱32.50", "₱1,500"])
  })
})

describe("deliveryNote", () => {
  it("uses today's prices", () => {
    expect(deliveryNote(products(30, 35))).toBe(
      "Delivery rate is ₱35 per gallon: ₱30 refill plus ₱5 delivery.",
    )

    expect(deliveryNote(products(32.1, 40))).toBe(
      "Delivery rate is ₱40 per gallon: ₱32.10 refill plus ₱7.90 delivery.",
    )
  })

  it("does not mention a delivery charge when there is none", () => {
    expect(deliveryNote(products(35, 35))).toBe("Delivery rate is ₱35 per gallon.")

    expect(deliveryNote([products(30, 35)[1]])).toBe("Delivery rate is ₱35 per gallon.")

    expect(deliveryNote([])).toBe("")
  })
})
