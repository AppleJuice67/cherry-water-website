import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import {
  addInventoryItem,
  backupReminder,
  exportBackup,
  getBackupStatus,
  importBackup,
  isEmpty,
  listSales,
  loadInventory,
  loadProducts,
  loadSettings,
  markBackedUp,
  removeInventoryItem,
  resetAllData,
  saveSale,
  saveSettings,
  setInventoryQuantity,
  setProductPrices,
  useStore,
  voidSale,
} from "./service"

import { createMemoryStore, type Row, type StoreName } from "./store"

import type { OrderItem } from "../types"

const containers = "water-gallon-container"

const defaults = {
  containerItemId: containers,
  waterBillCategoryId: "water-bill",
  electricityBillCategoryId: "electricity-bill",
}

const pickup = (quantity: number, price = 30): OrderItem => ({
  id: "pickup",
  name: "20L Gallon Pickup",
  price,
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

async function priceOf(productId: string) {
  return (await loadProducts()).find((product) => product.id === productId)?.price
}

const newContainer = () =>
  addInventoryItem({
    name: "Blue gallon",
    categoryId: "containers",
    unit: "pieces",
    quantity: 20,
    minimumStock: null,
  })

const at = (day: number, hour: number) => new Date(2026, 11, day, hour)

beforeEach(() => {
  vi.useFakeTimers()

  vi.setSystemTime(at(22, 10))

  useStore(createMemoryStore())
})

afterEach(() => vi.useRealTimers())

describe("prices", () => {
  it("lists the products in the usual order, without the custom sale", async () => {
    expect((await loadProducts()).map(({ id, price }) => [id, price])).toEqual([
      ["pickup", 30],
      ["delivery", 35],
      ["15l", 15],
      ["mineral", 220],
      ["empty", 200],
    ])
  })

  it("charges the new price from then on, and leaves past sales alone", async () => {
    await saveSale({ customer: "Before", items: [pickup(2)] })

    await setProductPrices({ pickup: 32.5 })

    await saveSale({ customer: "After", items: [pickup(2, 32.5)] })

    expect(
      Object.fromEntries((await listSales()).map((sale) => [sale.customer, sale.amount])),
    ).toEqual({ Before: 60, After: 65 })
  })

  it("never records a price the cashier did not see", async () => {
    await setProductPrices({ pickup: 32 })

    await expect(saveSale({ customer: "", items: [pickup(1, 30)] })).rejects.toThrow("price")

    expect(await listSales()).toEqual([])
  })

  it.each([0, -5, 0.001, Number.NaN, Number.POSITIVE_INFINITY, 1_000_000])(
    "refuses a price of %s and changes nothing",
    async (price) => {
      await expect(setProductPrices({ delivery: 40, pickup: price })).rejects.toThrow("price")

      expect((await loadProducts()).map((product) => product.price)).toEqual([30, 35, 15, 220, 200])
    },
  )

  it("refuses products that do not exist or have no fixed price", async () => {
    await expect(setProductPrices({ soda: 20 })).rejects.toThrow("not found")

    await expect(setProductPrices({ "custom-sale": 20 })).rejects.toThrow("not found")
  })
})

describe("settings for stock and bills", () => {
  it("starts with the item and categories the app always used", async () => {
    expect(await loadSettings()).toEqual(defaults)
  })

  it("takes sold containers from the chosen item, for example one made again", async () => {
    await removeInventoryItem(containers)

    const item = await newContainer()

    await saveSettings({ containerItemId: item.id })

    await saveSale({ customer: "", items: [emptyContainer(3)] })

    expect(await stockOf(item.id)).toBe(17)
  })

  it("puts voided containers back where they came from, even after the setting changed", async () => {
    await setInventoryQuantity(containers, 10)

    const sale = await saveSale({ customer: "", items: [emptyContainer(4)] })

    const item = await newContainer()

    await saveSettings({ containerItemId: item.id })

    await voidSale(sale.id)

    expect(await stockOf(containers)).toBe(10)

    expect(await stockOf(item.id)).toBe(20)
  })

  it("leaves stock alone when no item is chosen", async () => {
    await setInventoryQuantity(containers, 10)

    await saveSettings({ containerItemId: null })

    await saveSale({ customer: "", items: [emptyContainer(4)] })

    expect(await stockOf(containers)).toBe(10)
  })

  it("refuses an item or category that does not exist", async () => {
    await expect(saveSettings({ containerItemId: "gone" })).rejects.toThrow("no longer")

    await expect(saveSettings({ waterBillCategoryId: "gone" })).rejects.toThrow("no longer")

    expect(await loadSettings()).toEqual(defaults)
  })
})

// What a device that used the app before prices and settings could be changed has
// saved: no settings, a sale that does not say which item its containers came from,
// and a last change without the time the changes began.
describe("data already on a device", () => {
  const oldSale = {
    id: "CW-OLD",
    soldAt: at(21, 16).toISOString(),
    customer: "Aling Nena",
    status: "Paid",
    totalAmount: 400,
    containersDeducted: 2,
    items: [
      { productId: "empty", productName: "Empty Water Container", unitPrice: 200, quantity: 2 },
    ],
  }

  beforeEach(async () => {
    const store = createMemoryStore()

    useStore(store)

    await loadInventory()

    const saved: [StoreName, object][] = [
      ["sales", oldSale],
      ["inventoryItems", { id: containers, name: "Water Gallon Container", categoryId: "containers", unit: "pieces", quantity: 8, minimumStock: null }],
      ["meta", { id: "lastChange", at: oldSale.soldAt }],
    ]

    for (const [name, row] of saved) await store.put(name, row as Row)
  })

  it("opens with its sales, stock, prices and the usual settings", async () => {
    expect((await listSales()).map((sale) => sale.amount)).toEqual([400])

    expect(await stockOf(containers)).toBe(8)

    expect(await priceOf("pickup")).toBe(30)

    expect(await loadSettings()).toEqual(defaults)
  })

  it("puts the containers of an old sale back when it is voided", async () => {
    const item = await newContainer()

    await saveSettings({ containerItemId: item.id })

    await voidSale(oldSale.id)

    expect(await stockOf(containers)).toBe(10)

    expect(await stockOf(item.id)).toBe(20)
  })

  it("keeps reminding about yesterday's changes after a new sale", async () => {
    expect(backupReminder(await getBackupStatus())).toBe("overdue")

    await saveSale({ customer: "", items: [pickup(1)] })

    expect(backupReminder(await getBackupStatus())).toBe("overdue")
  })
})

describe("prices and settings in a backup file", () => {
  // Files made before this version have no settings.
  const withoutSettings = (file: string) => {
    const { settings, ...old } = JSON.parse(file)

    expect(settings).toBeDefined()

    return JSON.stringify(old)
  }

  it("come back on another device", async () => {
    await setProductPrices({ pickup: 33 })

    const item = await newContainer()

    await saveSettings({ containerItemId: item.id, electricityBillCategoryId: null })

    const file = await exportBackup()

    useStore(createMemoryStore())

    await importBackup(file)

    expect(await priceOf("pickup")).toBe(33)

    expect(await loadSettings()).toEqual({
      containerItemId: item.id,
      waterBillCategoryId: "water-bill",
      electricityBillCategoryId: null,
    })
  })

  it("a file made before settings existed still works, and brings back its prices", async () => {
    await saveSale({ customer: "Suki", items: [pickup(1)] })

    const old = withoutSettings(await exportBackup())

    await setProductPrices({ pickup: 40 })

    await importBackup(old)

    expect((await listSales()).map((sale) => sale.customer)).toEqual(["Suki"])

    expect(await priceOf("pickup")).toBe(30)

    expect(await loadSettings()).toEqual(defaults)
  })

  it("an old file keeps today's setting only when the file has that item", async () => {
    const before = withoutSettings(await exportBackup())

    const item = await newContainer()

    const after = withoutSettings(await exportBackup())

    await saveSettings({ containerItemId: item.id })

    await importBackup(after)

    expect((await loadSettings()).containerItemId).toBe(item.id)

    await importBackup(before)

    expect((await loadSettings()).containerItemId).toBe(containers)
  })

  it.each([["thirty"], [null], [-1]])("refuses a file with a product priced %s", async (price) => {
    const file = JSON.parse(await exportBackup())

    file.data.products[0].price = price

    await expect(importBackup(JSON.stringify(file))).rejects.toThrow("product")

    expect(await priceOf("pickup")).toBe(30)
  })

  it("go back to the start when everything is erased", async () => {
    await setProductPrices({ pickup: 33 })

    await saveSettings({ containerItemId: null })

    await resetAllData()

    expect(await priceOf("pickup")).toBe(30)

    expect(await loadSettings()).toEqual(defaults)
  })
})

describe("prices and settings count as entered data", () => {
  it.each([
    ["a new price", () => setProductPrices({ pickup: 32 })],
    ["a setting", () => saveSettings({ containerItemId: null })],
  ])("isEmpty is false after %s, and a backup is needed", async (_what, change) => {
    expect(await isEmpty()).toBe(true)

    await change()

    expect(await isEmpty()).toBe(false)

    expect((await getBackupStatus()).lastChangeAt).toBe(at(22, 10).toISOString())
  })
})

describe("the backup reminder stays until a backup is made", () => {
  it("through the next morning's sales, and starts over after a backup", async () => {
    vi.setSystemTime(at(21, 16))

    await saveSale({ customer: "Yesterday", items: [pickup(1)] })

    vi.setSystemTime(at(22, 8))

    await saveSale({ customer: "This morning", items: [pickup(1)] })

    expect(backupReminder(await getBackupStatus())).toBe("overdue")

    vi.setSystemTime(at(22, 9))

    await markBackedUp()

    expect(backupReminder(await getBackupStatus())).toBeNull()

    vi.setSystemTime(at(22, 10))

    await saveSale({ customer: "After the backup", items: [pickup(1)] })

    expect(backupReminder(await getBackupStatus())).toBeNull()

    expect(backupReminder(await getBackupStatus(), at(22, 18))).toBe("closing")
  })
})
