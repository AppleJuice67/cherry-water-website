import type { SalesRecord } from "../types"

export type ChartDay = {
  amount: number
  label: string
}

// Group paid sales by month for the all-time chart.

export function getMonthlySales(records: SalesRecord[], today: string): ChartDay[] {
  const monthlyTotals = new Map<string, number>()

  for (const record of records) {
    const month = record.date.slice(0, 7)

    monthlyTotals.set(month, (monthlyTotals.get(month) ?? 0) + record.amount)
  }

  const firstSaleDate = records.reduce(
    (earliest, record) => (record.date < earliest ? record.date : earliest),

    today,
  )

  const month = new Date(`${firstSaleDate.slice(0, 7)}-01T00:00:00Z`)

  const lastMonth = new Date(`${today.slice(0, 7)}-01T00:00:00Z`)

  const monthlySales: ChartDay[] = []

  while (month <= lastMonth) {
    const key = month.toISOString().slice(0, 7)

    monthlySales.push({
      amount: monthlyTotals.get(key) ?? 0,

      label: new Intl.DateTimeFormat("en", {
        month: "short",

        year: "2-digit",

        timeZone: "UTC",
      }).format(month),
    })

    month.setUTCMonth(month.getUTCMonth() + 1)
  }

  return monthlySales
}

// Build one chart bar per date in the seven-day dashboard period.

export function getWeeklySales(records: SalesRecord[], today: string): ChartDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T00:00:00Z`)

    date.setUTCDate(date.getUTCDate() - (6 - index))

    const dateKey = date.toISOString().slice(0, 10)

    return {
      amount: records

        .filter((record) => record.date === dateKey)

        .reduce((total, record) => total + record.amount, 0),

      label:
        new Intl.DateTimeFormat("en", {
          weekday: "short",
          timeZone: "UTC",
        }).format(date) + ` ${date.getUTCDate()}`,
    }
  })
}

// Every saved customer name, newest first. Names that differ only by capital
// letters or extra spaces are treated as the same customer. Customers who still
// owe money are included; voided orders are not, as they may be typing mistakes.

export function getCustomerNames(records: SalesRecord[]): string[] {
  const customerNames: string[] = []

  const seenNames = new Set<string>()

  for (const record of records) {
    if (record.status !== "Paid" && record.status !== "Unpaid") continue

    const name = record.customer.trim()

    const key = name.toLowerCase()

    if (!name || key === "walk-in customer" || seenNames.has(key)) continue

    seenNames.add(key)

    customerNames.push(name)
  }

  return customerNames
}
