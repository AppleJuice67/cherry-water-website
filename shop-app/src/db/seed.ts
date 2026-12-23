import type { Row } from "./store"

// Starting data every new copy of the app begins with (same as the old server).

export type StoredProduct = Row & {
  name: string
  description: string
  price: number
  active: boolean
}

export type StoredSale = Row & {
  soldAt: string
  customer: string
  status: "Paid" | "Unpaid" | "Refunded" | "Voided"
  totalAmount: number
  containersDeducted?: number
  // The stock item those containers came from. Older sales do not have it.
  containerItemId?: string
  // When an unpaid sale was marked as paid.
  paidAt?: string
  items: {
    productId: string
    productName: string
    unitPrice: number
    quantity: number
  }[]
}

export type StoredExpense = Row & {
  categoryId: string
  date: string
  amount: number
  note: string
  createdAt: string
}

export type StoredInventoryItem = Row & {
  name: string
  categoryId: string
  unit: string
  quantity: number | null
  minimumStock: number | null
}

export type NamedRow = Row & { name: string }

export const seedProducts: StoredProduct[] = [
  { id: "pickup", name: "20L Gallon Pickup", description: "Refill · Customer pickup", price: 30, active: true },
  { id: "delivery", name: "20L Gallon Delivery", description: "Refill · Delivery included", price: 35, active: true },
  { id: "15l", name: "15L Container", description: "15-liter water refill", price: 15, active: true },
  { id: "mineral", name: "Water Container with Mineral Water", description: "Container + mineral water", price: 220, active: true },
  { id: "empty", name: "Empty Water Container", description: "Container only · No water", price: 200, active: true },
  { id: "custom-sale", name: "Custom sale", description: "One-time custom charge", price: 0, active: true },
]

export const seedInventoryCategories: NamedRow[] = [
  { id: "containers", name: "Containers" },
  { id: "cleaning-supplies", name: "Cleaning Supplies" },
]

export const seedInventoryItems: StoredInventoryItem[] = [
  { id: "water-gallon-container", name: "Water Gallon Container", categoryId: "containers", unit: "pieces", quantity: null, minimumStock: null },
  { id: "joy-dishwashing-liquid", name: "Joy Dishwashing Liquid", categoryId: "cleaning-supplies", unit: "pieces", quantity: null, minimumStock: null },
]

export const seedExpenseCategories: NamedRow[] = [
  { id: "joy-dishwashing-liquid", name: "Joy Dishwashing Liquid" },
  { id: "motorcycle-gas", name: "Motorcycle Gas" },
  { id: "water-bill", name: "Water Bill" },
  { id: "electricity-bill", name: "Electricity Bill" },
  { id: "rent", name: "Rent" },
]

// Format a date as YYYY-MM-DD in the device's local time.

export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0")

  const day = String(date.getDate()).padStart(2, "0")

  return `${date.getFullYear()}-${month}-${day}`
}

// Small repeatable random generator so sample data looks the same every time.

function randomGenerator(seed: number) {
  let state = seed

  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296

    return state / 4294967296
  }
}

// Build about two weeks of made-up sales and a few months of bills for demos.

export function buildSampleData(now: Date) {
  const random = randomGenerator(2026)

  const pick = <T,>(list: T[]) => list[Math.floor(random() * list.length)]

  const between = (low: number, high: number) =>
    low + Math.floor(random() * (high - low + 1))

  const customers = [
    "Aling Nena",
    "Kuya Ben",
    "Mang Tonyo",
    "Ate Liza",
    "Sari-sari Store",
    "Kapitbahay Ramon",
    "Walk-in customer",
    "Walk-in customer",
  ]

  const sales: StoredSale[] = []

  for (let daysAgo = 13; daysAgo >= 0; daysAgo--) {
    const orders = daysAgo === 0 ? between(3, 5) : between(4, 8)

    for (let index = 0; index < orders; index++) {
      const soldAt = new Date(now)

      soldAt.setDate(now.getDate() - daysAgo)

      const lastHour = daysAgo === 0 ? Math.max(7, Math.min(19, now.getHours() - 1)) : 19

      soldAt.setHours(between(7, lastHour), between(0, 59), 0, 0)

      const roll = random()

      const lines: [string, number][] =
        roll < 0.5
          ? [["pickup", between(1, 6)]]
          : roll < 0.8
            ? [["delivery", between(1, 4)]]
            : roll < 0.9
              ? [["pickup", between(1, 3)], ["15l", between(1, 2)]]
              : [[pick(["mineral", "empty"]), 1]]

      const items = lines.map(([productId, quantity]) => {
        const product = seedProducts.find((entry) => entry.id === productId)!

        return {
          productId,
          productName: product.name,
          unitPrice: product.price,
          quantity,
        }
      })

      sales.push({
        id: `CW-sample-${daysAgo}-${index}`,
        soldAt: soldAt.toISOString(),
        customer: pick(customers),
        status: "Paid",
        totalAmount: items.reduce(
          (total, item) => total + item.unitPrice * item.quantity,
          0,
        ),
        items,
      })
    }
  }

  const expenses: StoredExpense[] = []

  const addExpense = (categoryId: string, date: Date, amount: number, note: string) => {
    if (date > now) return

    expenses.push({
      id: `EXP-sample-${expenses.length}`,
      categoryId,
      date: dateKey(date),
      amount,
      note,
      createdAt: date.toISOString(),
    })
  }

  for (let monthsAgo = 5; monthsAgo >= 0; monthsAgo--) {
    const month = new Date(now.getFullYear(), now.getMonth() - monthsAgo, 1)

    addExpense("rent", month, 6000, "Monthly rent")

    addExpense("water-bill", new Date(month.getFullYear(), month.getMonth(), 5), between(600, 950), "")

    addExpense("electricity-bill", new Date(month.getFullYear(), month.getMonth(), 8), between(2800, 3800), "")
  }

  ;[2, 6, 10].forEach((daysAgo) => {
    const date = new Date(now)

    date.setDate(now.getDate() - daysAgo)

    addExpense("motorcycle-gas", date, 100, "Unleaded")
  })

  const inventoryItems = seedInventoryItems.map((item) => ({
    ...item,
    quantity: item.id === "water-gallon-container" ? 24 : 6,
  }))

  return { sales, expenses, inventoryItems }
}
