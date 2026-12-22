import { describe, expect, it } from "vitest"

import { getCustomerNames, getMonthlySales, getWeeklySales } from "./salesSummaries"

import type { SalesRecord } from "../types"

let nextId = 0

const sale = (date: string, amount: number, more: Partial<SalesRecord> = {}): SalesRecord => ({
  id: `CW-${nextId++}`,
  date,
  time: "9:00 AM",
  customer: "Walk-in customer",
  refills: 1,
  amount,
  status: "Paid",
  ...more,
})

describe("getMonthlySales", () => {
  it("has one bar per month from the first sale to today, including empty months", () => {
    const records = [sale("2026-12-22", 100), sale("2026-12-01", 50), sale("2026-10-31", 30)]

    expect(getMonthlySales(records, "2026-12-22")).toEqual([
      { label: "Oct 26", amount: 30 },
      { label: "Nov 26", amount: 0 },
      { label: "Dec 26", amount: 150 },
    ])
  })

  it("continues across a new year", () => {
    const months = getMonthlySales([sale("2026-12-31", 10), sale("2027-01-01", 20)], "2027-01-31")

    expect(months.map((month) => month.amount)).toEqual([10, 20])
  })

  it("shows the current month when there are no sales yet", () => {
    expect(getMonthlySales([], "2026-12-22")).toEqual([{ label: "Dec 26", amount: 0 }])
  })
})

describe("getWeeklySales", () => {
  it("has seven days ending today", () => {
    const days = getWeeklySales([sale("2026-12-22", 100), sale("2026-12-16", 40), sale("2026-12-15", 999)], "2026-12-22")

    expect(days.map((day) => day.amount)).toEqual([40, 0, 0, 0, 0, 0, 100])

    expect(days[6].label).toBe("Tue 22")
  })
})

describe("getCustomerNames", () => {
  it("includes customers who still owe money", () => {
    expect(getCustomerNames([sale("2026-12-22", 30, { customer: "Suki", status: "Unpaid" })])).toEqual(["Suki"])
  })

  it("lists each customer once, newest first, without walk-ins or voided orders", () => {
    const names = getCustomerNames([
      sale("2026-12-22", 30, { customer: "Mang Tonyo" }),
      sale("2026-12-22", 30, { customer: "Typo Name", status: "Voided" }),
      sale("2026-12-21", 30, { customer: " mang tonyo " }),
      sale("2026-12-21", 30, { customer: "Walk-in customer" }),
      sale("2026-12-20", 30, { customer: "Ate Liza" }),
    ])

    expect(names).toEqual(["Mang Tonyo", "Ate Liza"])
  })
})
