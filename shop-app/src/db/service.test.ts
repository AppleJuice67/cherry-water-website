import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  addExpense,
  addExpenseCategory,
  backupReminder,
  deleteVoidedSale,
  exportBackup,
  importBackup,
  isEmpty,
  listSales,
  loadDashboard,
  loadExpenses,
  loadInventory,
  loadSampleData,
  markSalePaid,
  saveSale,
  setInventoryQuantity,
  useStore,
  voidSale,
  type BackupStatus,
} from "./service"

import { createMemoryStore } from "./store"

import type { OrderItem } from "../types"

const containers = "water-gallon-container"

const pickup = (quantity: number): OrderItem => ({
  id: "pickup",
  name: "20L Gallon Pickup",
  price: 30,
  quantity,
})

const emptyContainer = (quantity: number): OrderItem => ({
  id: "empty",
  name: "Empty Water Container",
  price: 200,
  quantity,
})

async function stockOf(itemId: string) {
  return (await loadInventory()).items.find((item) => item.id === itemId)?.quantity
}

beforeEach(() => {
  vi.useFakeTimers()

  vi.setSystemTime(new Date(2026, 11, 22, 10, 0))

  useStore(createMemoryStore())
})

afterEach(() => vi.useRealTimers())

describe("saving a sale", () => {
  it("adds up the items and saves the sale as paid", async () => {
    const sale = await saveSale({
      customer: "Aling Nena",
      items: [pickup(3), { id: "delivery", name: "Delivery", price: 35, quantity: 2 }],
    })

    expect(sale).toMatchObject({ amount: 160, refills: 5, status: "Paid", date: "2026-12-22" })
  })

  it("keeps the exact charge of a custom sale", async () => {
    const sale = await saveSale({
      customer: "",
      items: [{ id: "custom-sale:1", name: "Custom sale", price: 33.33, quantity: 3, totalAmount: 100 }],
    })

    expect(sale).toMatchObject({ amount: 100, customer: "Walk-in customer" })
  })

  it("refuses an empty order and quantities that are not whole numbers", async () => {
    await expect(saveSale({ customer: "", items: [] })).rejects.toThrow("at least one item")

    await expect(saveSale({ customer: "", items: [pickup(1.5)] })).rejects.toThrow("whole number")

    expect(await listSales()).toEqual([])
  })

  it("never replaces another sale, even when the start of the id repeats", async () => {
    const ids = [
      "aaaaaaaa-0000-4000-8000-000000000001",
      "aaaaaaaa-0000-4000-8000-000000000002",
    ] as const

    const randomUUID = vi.spyOn(crypto, "randomUUID")

    ids.forEach((id) => randomUUID.mockReturnValueOnce(id))

    await saveSale({ customer: "First", items: [pickup(1)] })

    await saveSale({ customer: "Second", items: [pickup(1)] })

    randomUUID.mockRestore()

    expect((await listSales()).map((sale) => sale.customer).sort()).toEqual(["First", "Second"])
  })
})

describe("container stock", () => {
  it("goes down when containers are sold, but not for refills", async () => {
    await setInventoryQuantity(containers, 10)

    await saveSale({ customer: "", items: [emptyContainer(2), pickup(5)] })

    expect(await stockOf(containers)).toBe(8)
  })

  it("never goes below zero, and voiding returns only what was taken", async () => {
    await setInventoryQuantity(containers, 1)

    const sale = await saveSale({ customer: "", items: [emptyContainer(3)] })

    expect(await stockOf(containers)).toBe(0)

    await voidSale(sale.id)

    expect(await stockOf(containers)).toBe(1)
  })

  it("stays unset when it was never counted", async () => {
    await saveSale({ customer: "", items: [emptyContainer(1)] })

    expect(await stockOf(containers)).toBeNull()
  })
})

describe("unpaid orders", () => {
  it("can be marked as paid once", async () => {
    const sale = await saveSale({ customer: "Suki", items: [pickup(1)], paid: false })

    expect(sale.status).toBe("Unpaid")

    expect((await markSalePaid(sale.id)).status).toBe("Paid")

    await expect(markSalePaid(sale.id)).rejects.toThrow("Only unpaid sales")
  })

  it("can be voided without being paid first, and containers go back to stock", async () => {
    await setInventoryQuantity(containers, 5)

    const sale = await saveSale({ customer: "Suki", items: [emptyContainer(2)], paid: false })

    expect(await stockOf(containers)).toBe(3)

    expect((await voidSale(sale.id)).status).toBe("Voided")

    expect(await stockOf(containers)).toBe(5)
  })
})

describe("voiding and deleting", () => {
  it("refuses to void twice, so stock is not returned twice", async () => {
    await setInventoryQuantity(containers, 5)

    const sale = await saveSale({ customer: "", items: [emptyContainer(1)] })

    await voidSale(sale.id)

    await expect(voidSale(sale.id)).rejects.toThrow("already voided")

    expect(await stockOf(containers)).toBe(5)
  })

  it("only deletes sales that were voided first", async () => {
    const sale = await saveSale({ customer: "", items: [pickup(1)] })

    await expect(deleteVoidedSale(sale.id)).rejects.toThrow("Void the sale first")

    await voidSale(sale.id)

    await deleteVoidedSale(sale.id)

    expect(await listSales()).toEqual([])
  })
})

describe("dashboard", () => {
  it("leaves out voided sales and adds up expenses by category", async () => {
    await saveSale({ customer: "", items: [pickup(1)] })

    await voidSale((await saveSale({ customer: "", items: [pickup(9)] })).id)

    await addExpense({ categoryId: "motorcycle-gas", date: "2026-12-22", amount: 100, note: "" })

    await addExpense({ categoryId: "motorcycle-gas", date: "2026-12-22", amount: 50, note: "" })

    const data = await loadDashboard("today", "2026-12-22")

    expect(data.salesRecords.map((sale) => sale.amount)).toEqual([30])

    expect(data.expenses).toEqual([{ name: "Motorcycle Gas", amount: 150 }])

    expect(data.expenseTotal).toBe(150)
  })

  it("counts seven days including today", async () => {
    for (const day of [15, 16, 22]) {
      vi.setSystemTime(new Date(2026, 11, day, 9, 0))

      await saveSale({ customer: `Day ${day}`, items: [pickup(1)] })
    }

    const { salesRecords } = await loadDashboard("7days", "2026-12-22")

    expect(salesRecords.map((sale) => sale.customer)).toEqual(["Day 22", "Day 16"])
  })
})

describe("backup file", () => {
  it("brings everything back on another device", async () => {
    await setInventoryQuantity(containers, 7)

    await saveSale({ customer: "Suki", items: [pickup(2)], paid: false })

    await addExpense({ categoryId: "rent", date: "2026-12-01", amount: 6000, note: "Rent" })

    const file = await exportBackup()

    const before = { sales: await listSales(), expenses: await loadExpenses(), stock: await loadInventory() }

    useStore(createMemoryStore())

    await importBackup(file)

    expect({ sales: await listSales(), expenses: await loadExpenses(), stock: await loadInventory() }).toEqual(before)
  })

  it("keeps the current data when the file is not usable", async () => {
    await saveSale({ customer: "Keep me", items: [pickup(1)] })

    const good = JSON.parse(await exportBackup())

    const { sales: _sales, ...withoutSales } = good.data

    const badFiles = [
      "not json",
      JSON.stringify({ app: "something-else", version: 1, data: good.data }),
      JSON.stringify({ ...good, data: withoutSales }),
      JSON.stringify({ ...good, data: { ...good.data, sales: [{ id: "x", soldAt: "soon", totalAmount: 1, items: [] }] } }),
    ]

    for (const file of badFiles) await expect(importBackup(file)).rejects.toThrow()

    expect((await listSales()).map((sale) => sale.customer)).toEqual(["Keep me"])
  })
})

describe("isEmpty (may sample data replace this safely?)", () => {
  it("is true for a brand-new app", async () => {
    expect(await isEmpty()).toBe(true)
  })

  it.each([
    ["a sale", () => saveSale({ customer: "", items: [pickup(1)] })],
    ["an expense", () => addExpense({ categoryId: "rent", date: "2026-12-01", amount: 6000, note: "" })],
    ["a stock count", () => setInventoryQuantity(containers, 12)],
    ["a new category", () => addExpenseCategory("Snacks")],
  ])("is false after entering %s", async (_what, enter) => {
    await enter()

    expect(await isEmpty()).toBe(false)
  })

  it("is false after loading sample data", async () => {
    await loadSampleData()

    expect(await isEmpty()).toBe(false)
  })
})

describe("backup reminder", () => {
  const status = (lastChange: Date, more: Partial<BackupStatus> = {}): BackupStatus => ({
    lastBackupAt: null,
    lastChangeAt: lastChange.toISOString(),
    hasData: true,
    snoozedUntil: null,
    ...more,
  })

  const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute)

  it("waits until closing time for today's changes", () => {
    expect(backupReminder(status(at(22, 9)), at(22, 17, 29))).toBeNull()

    expect(backupReminder(status(at(22, 9)), at(22, 17, 30))).toBe("closing")
  })

  it("does not say it is closing time the next morning", () => {
    expect(backupReminder(status(at(21, 16)), at(22, 8))).toBe("overdue")
  })

  it("stays quiet when backed up, snoozed, or empty", () => {
    const evening = at(22, 18)

    expect(backupReminder(status(at(22, 9), { lastBackupAt: at(22, 12).toISOString() }), evening)).toBeNull()

    expect(backupReminder(status(at(22, 9), { snoozedUntil: at(22, 19).toISOString() }), evening)).toBeNull()

    expect(backupReminder(status(at(22, 9), { hasData: false }), evening)).toBeNull()
  })
})
