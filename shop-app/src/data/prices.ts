import type { Product } from "../types"

// Show whole pesos without centavos: ₱30, but ₱32.50.

export function formatPrice(price: number): string {
  return `₱${price.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(price) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}

// Explain the delivery price next to an order that has a delivery in it.

export function deliveryNote(products: Product[]): string {
  const priceOf = (id: string) => products.find((product) => product.id === id)?.price

  const delivery = priceOf("delivery")

  if (delivery === undefined) return ""

  const refill = priceOf("pickup") ?? delivery

  const extra = Math.round((delivery - refill) * 100) / 100

  return extra > 0
    ? `Delivery rate is ${formatPrice(delivery)} per gallon: ${formatPrice(refill)} refill plus ${formatPrice(extra)} delivery.`
    : `Delivery rate is ${formatPrice(delivery)} per gallon.`
}
