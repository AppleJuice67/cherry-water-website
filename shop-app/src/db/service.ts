import type {
  AppSettings,
  ExpenseCategory,
  ExpenseRecord,
  ExpenseRow,
  InventoryCategory,
  InventoryItem,
  OrderItem,
  Product,
  SalesRecord,
} from "../types"

import {
  buildSampleData,
  dateKey,
  seedExpenseCategories,
  seedInventoryCategories,
  seedInventoryItems,
  seedProducts,
  type NamedRow,
  type StoredExpense,
  type StoredInventoryItem,
  type StoredProduct,
  type StoredSale,
} from "./seed"

import {
  createIndexedDbStore,
  createMemoryStore,
  type Row,
  type Store,
} from "./store"

// All app data and rules live here. They replace the old Express + SQLite server,
// so checking prices, totals, and names now happens on the device.

let activeStore: Store | null = null

let readyPromise: Promise<Store> | null = null

type LastChange = Row & {
  at: string
  // The first change that is not in a backup yet. Older data does not have it.
  since?: string
}

const settingsId = "settings"

// Remember when anything last changed, so we know if a backup is out of date.
// (Writes to the "meta" table are not changes, except the settings.)
function trackChanges(store: Store): Store {
  async function touch() {
    const at = new Date().toISOString()

    const previous = await store.get<LastChange>("meta", "lastChange")

    const lastBackup = await store.get<Row & { at: string }>("meta", "lastBackup")

    const notBackedUp = previous && previous.at > (lastBackup?.at ?? "")

    const change: LastChange = {
      id: "lastChange",
      at,
      since: notBackedUp ? (previous.since ?? previous.at) : at,
    }

    await store.put("meta", change)
  }

  return {
    getAll: (name) => store.getAll(name),

    get: (name, id) => store.get(name, id),

    async put(name, value) {
      await store.put(name, value)

      if (name !== "meta" || value.id === settingsId) await touch()
    },

    async putMany(name, values) {
      await store.putMany(name, values)

      if (name !== "meta") await touch()
    },

    async putBatch(entries) {
      await store.putBatch(entries)

      if (entries.some((entry) => entry.name !== "meta")) await touch()
    },

    async remove(name, id) {
      await store.remove(name, id)

      if (name !== "meta") await touch()
    },

    async replaceAll(data) {
      await store.replaceAll(data)

      await touch()
    },
  }
}

// Use another store, such as an in-memory one for tests.

export function useStore(store: Store | null) {
  activeStore = store

  readyPromise = null
}

// Open the store once and add the starting data on the very first run.

function ready(): Promise<Store> {
  readyPromise ??= (async () => {
    activeStore ??=
      typeof indexedDB === "undefined"
        ? createMemoryStore()
        : createIndexedDbStore()

    const store = activeStore

    if (!(await store.get("meta", "seeded"))) {
      await store.replaceAll(freshData())
    }

    // Start-up data is saved directly, so a brand-new app has no "changes" yet.
    return trackChanges(store)
  })()

  return readyPromise
}

// The starting data without any sales, expenses, or stock counts.

function freshData() {
  return {
    products: seedProducts,
    inventoryCategories: seedInventoryCategories,
    inventoryItems: seedInventoryItems,
    expenseCategories: seedExpenseCategories,
    meta: [{ id: "seeded" }],
  }
}

// Make a unique id even on pages that are not served over HTTPS. The whole id is
// kept: saving a sale whose id already exists would replace the older sale.

function makeId(prefix: string): string {
  const unique =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`

  return `${prefix}-${unique.toUpperCase()}`
}

const datePattern = /^\d{4}-\d{2}-\d{2}$/

// Check that a YYYY-MM-DD string is a real calendar date.

function isRealDate(value: unknown): value is string {
  if (typeof value !== "string" || !datePattern.test(value)) return false

  const [year, month, day] = value.split("-").map(Number)

  const date = new Date(year, month - 1, day)

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  )
}

// Move a YYYY-MM-DD date forwards or backwards by whole days.

function addDays(key: string, days: number): string {
  const [year, month, day] = key.split("-").map(Number)

  return dateKey(new Date(year, month - 1, day + days))
}

const timeFormat = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
})

// Empty containers are sold without water and are not counted as refills.
const nonRefillProductIds = new Set(["empty"])

// Convert a saved sale into the row shown in the app.

function toSalesRecord(sale: StoredSale): SalesRecord {
  const soldAt = new Date(sale.soldAt)

  return {
    id: sale.id,
    date: dateKey(soldAt),
    time: timeFormat.format(soldAt),
    customer: sale.customer,
    refills: sale.items
      .filter((item) => !nonRefillProductIds.has(item.productId))
      .reduce((total, item) => total + item.quantity, 0),
    amount: sale.totalAmount,
    status: sale.status,
  }
}

// Newest sale first.

function newestFirst(sales: StoredSale[]) {
  return [...sales].sort((a, b) => b.soldAt.localeCompare(a.soldAt))
}

// Selling one of these products hands a container to the customer, so each one sold
// uses up one container from the stock item chosen in Settings. Refills do not,
// because customers bring their own container.
const containerProductIds = new Set(["mineral", "empty"])

// ---- Settings and prices ----

// The items and categories every new copy of the app starts with. They stay in use
// until someone chooses others in Settings.
const defaultSettings: AppSettings = {
  containerItemId: "water-gallon-container",
  waterBillCategoryId: "water-bill",
  electricityBillCategoryId: "electricity-bill",
}

// The table each setting points to, and what to call its rows in a message.
const settingTables = {
  containerItemId: { table: "inventoryItems", what: "stock item" },
  waterBillCategoryId: { table: "expenseCategories", what: "expense category" },
  electricityBillCategoryId: { table: "expenseCategories", what: "expense category" },
} as const

const settingKeys = Object.keys(settingTables) as (keyof AppSettings)[]

// Read the settings, using the usual item or category where nothing was chosen.

export async function loadSettings(): Promise<AppSettings> {
  const store = await ready()

  const saved = await store.get<Row & Partial<AppSettings>>("meta", settingsId)

  const { id: _id, ...chosen } = saved ?? { id: settingsId }

  return { ...defaultSettings, ...chosen }
}

// Change one or more settings. null means "none".

export async function saveSettings(
  change: Partial<AppSettings>,
): Promise<AppSettings> {
  const store = await ready()

  for (const key of settingKeys) {
    const id = change[key]

    const { table, what } = settingTables[key]

    if (id && !(await store.get(table, id))) {
      throw new Error(`That ${what} is no longer in your list. Choose another one.`)
    }
  }

  const settings = { ...(await loadSettings()), ...change }

  await store.put("meta", { id: settingsId, ...settings } as Row)

  return settings
}

// Choose the settings to use with the data of a backup file. A setting is kept only
// when the file has the item or category it points to.

function settingsFor(wanted: Partial<AppSettings>, data: Record<string, Row[]>): AppSettings {
  const settings = { ...defaultSettings }

  for (const key of settingKeys) {
    const id = wanted[key]

    if (id === null || data[settingTables[key].table].some((row) => row.id === id)) {
      settings[key] = id as string | null
    }
  }

  return settings
}

const customSaleId = "custom-sale"

const highestPrice = 100_000

// List the products on sale with their prices, in the order they are shown.

export async function loadProducts(): Promise<Product[]> {
  const store = await ready()

  const usualOrder = seedProducts.map((product) => product.id)

  const position = (id: string) =>
    usualOrder.includes(id) ? usualOrder.indexOf(id) : usualOrder.length

  return (await store.getAll<StoredProduct>("products"))
    .filter((product) => product.active && product.id !== customSaleId)
    .sort((a, b) => position(a.id) - position(b.id))
    .map(({ id, name, description, price }) => ({ id, name, description, price }))
}

// Change the prices of one or more products. Past sales keep the price they were
// sold at. Either every price is saved or none of them.

export async function setProductPrices(
  prices: Record<string, number>,
): Promise<Product[]> {
  const store = await ready()

  const changed: StoredProduct[] = []

  for (const [id, price] of Object.entries(prices)) {
    const product = await store.get<StoredProduct>("products", id)

    if (!product || id === customSaleId) throw new Error("That product was not found.")

    const rounded = Math.round(price * 100) / 100

    if (!Number.isFinite(rounded) || rounded <= 0 || rounded > highestPrice) {
      throw new Error(
        `Enter a price for ${product.name} above ₱0 and up to ₱${highestPrice.toLocaleString("en-US")}.`,
      )
    }

    changed.push({ ...product, price: rounded })
  }

  await store.putMany("products", changed)

  return loadProducts()
}

type SaleWrite = {
  name: "sales" | "inventoryItems"
  value: Row
}

// Load every saved sale so history survives a reload.

export async function listSales(): Promise<SalesRecord[]> {
  const store = await ready()

  return newestFirst(await store.getAll<StoredSale>("sales")).map(toSalesRecord)
}

// Check prices against the product list and save the sale.

export async function saveSale(order: {
  customer: string
  items: OrderItem[]
  // false saves the sale as Unpaid, to be marked as paid later.
  paid?: boolean
}): Promise<SalesRecord> {
  const store = await ready()

  const customer = order.customer.trim() || "Walk-in customer"

  if (customer.length > 120) {
    throw new Error("Customer name must be 120 characters or fewer.")
  }

  if (order.items.length === 0) {
    throw new Error("An order must contain at least one item.")
  }

  const products = new Map(
    (await store.getAll<StoredProduct>("products")).map((product) => [
      product.id,
      product,
    ]),
  )

  const lines = new Map<string, StoredSale["items"][number]>()

  const customLines: StoredSale["items"] = []

  for (const item of order.items) {
    const isCustom = item.id.startsWith("custom-sale:")

    const productId = isCustom ? customSaleId : item.id

    const product = products.get(productId)

    if (!product || !product.active) {
      throw new Error("One of the products in this order is unavailable.")
    }

    if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) {
      throw new Error("Item quantity must be a whole number of at least 1.")
    }

    if (item.quantity > 10000) throw new Error("Item quantity is too large.")

    if (isCustom) {
      const amount = item.totalAmount ?? item.price * item.quantity

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("A custom sale needs an amount greater than zero.")
      }

      customLines.push({
        productId,
        productName: product.name,
        unitPrice: amount / item.quantity,
        quantity: item.quantity,
      })

      continue
    }

    // Never record a different price from the one on the cashier's screen.
    if (item.price !== product.price) {
      throw new Error(
        `The price of ${product.name} is now ₱${product.price.toFixed(2)}. Check the new total, then save again.`,
      )
    }

    const existing = lines.get(productId)

    if (existing) existing.quantity += item.quantity
    else {
      lines.set(productId, {
        productId,
        productName: product.name,
        unitPrice: product.price,
        quantity: item.quantity,
      })
    }
  }

  const items = [...lines.values(), ...customLines]

  const totalAmount =
    Math.round(
      items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0) *
        100,
    ) / 100

  const sale: StoredSale = {
    id: makeId("CW"),
    soldAt: new Date().toISOString(),
    customer,
    status: order.paid === false ? "Unpaid" : "Paid",
    totalAmount,
    items,
  }

  // Take sold containers out of stock in the same save as the sale.
  // A stock count that was never entered stays unset, and stock never goes below 0.
  const writes: SaleWrite[] = [{ name: "sales", value: sale }]

  const containersSold = items
    .filter((item) => containerProductIds.has(item.productId))
    .reduce((total, item) => total + item.quantity, 0)

  const { containerItemId } = await loadSettings()

  if (containersSold > 0 && containerItemId) {
    const stock = await store.get<StoredInventoryItem>(
      "inventoryItems",
      containerItemId,
    )

    if (stock && stock.quantity !== null) {
      const stockQuantity = stock.quantity
      const updatedQuantity = Math.max(0, stockQuantity - containersSold)
      const updatedStock: StoredInventoryItem = {
        ...stock,
        quantity: updatedQuantity,
      }

      sale.containersDeducted = stockQuantity - updatedQuantity

      sale.containerItemId = containerItemId

      writes.push({ name: "inventoryItems", value: updatedStock })
    }
  }

  await store.putBatch(writes)

  return toSalesRecord(sale)
}

// Mark an unpaid sale as paid once the customer has paid.
export async function markSalePaid(saleId: string): Promise<SalesRecord> {
  const store = await ready()

  const sale = await store.get<StoredSale>("sales", saleId)

  if (!sale) throw new Error("Sale was not found.")

  if (sale.status !== "Unpaid") {
    throw new Error("Only unpaid sales can be marked as paid.")
  }

  const paid: StoredSale = {
    ...sale,
    status: "Paid",
    paidAt: new Date().toISOString(),
  }

  await store.put("sales", paid)

  return toSalesRecord(paid)
}

// Void a paid or unpaid sale and restore any containers it actually deducted from stock.
export async function voidSale(saleId: string): Promise<SalesRecord> {
  const store = await ready()

  const sale = await store.get<StoredSale>("sales", saleId)

  if (!sale) throw new Error("Sale was not found.")

  if (sale.status === "Voided") throw new Error("This sale is already voided.")

  if (sale.status !== "Paid" && sale.status !== "Unpaid") {
    throw new Error("Only paid or unpaid sales can be voided.")
  }

  const voided: StoredSale = { ...sale, status: "Voided" }

  const writes: SaleWrite[] = [{ name: "sales", value: voided }]

  if (sale.containersDeducted) {
    // Put them back where they came from, even if another item is chosen by now.
    const stock = await store.get<StoredInventoryItem>(
      "inventoryItems",
      sale.containerItemId ?? "water-gallon-container",
    )

    if (stock && stock.quantity !== null) {
      const restored: StoredInventoryItem = {
        ...stock,
        quantity: stock.quantity + sale.containersDeducted,
      }

      writes.push({ name: "inventoryItems", value: restored })
    }
  }

  await store.putBatch(writes)

  return toSalesRecord(voided)
}

// Permanently delete a sale. Only voided sales can be deleted.
export async function deleteVoidedSale(saleId: string): Promise<void> {
  const store = await ready()

  const sale = await store.get<StoredSale>("sales", saleId)

  if (!sale) throw new Error("Sale was not found.")

  if (sale.status !== "Voided") {
    throw new Error("Void the sale first, then you can delete it.")
  }

  await store.remove("sales", saleId)
}

export type DashboardRange = "today" | "7days" | "all" | "date"

// Gather sales and expense totals for the chosen period.

export async function loadDashboard(range: DashboardRange, date: string) {
  const store = await ready()

  if (!["today", "7days", "all", "date"].includes(range)) {
    throw new Error("Range must be today, 7days, all, or date.")
  }

  if (range === "date" && !isRealDate(date)) {
    throw new Error("A valid date in YYYY-MM-DD format is required.")
  }

  const today = dateKey(new Date())

  const inRange = (day: string) =>
    range === "today"
      ? day === today
      : range === "7days"
        ? day >= addDays(today, -6) && day <= today
        : range === "date"
          ? day === date
          : true

  const salesRecords = newestFirst(await store.getAll<StoredSale>("sales"))
    .map(toSalesRecord)
    .filter((record) => record.status !== "Voided" && inRange(record.date))

  const categoryNames = new Map(
    (await store.getAll<NamedRow>("expenseCategories")).map((category) => [
      category.id,
      category.name,
    ]),
  )

  const totals = new Map<string, number>()

  for (const expense of await store.getAll<StoredExpense>("expenses")) {
    if (!inRange(expense.date)) continue

    const name = categoryNames.get(expense.categoryId) ?? "Other"

    totals.set(name, (totals.get(name) ?? 0) + expense.amount)
  }

  const expenses: ExpenseRow[] = [...totals]
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => a.name.localeCompare(b.name))

  return {
    today,
    salesRecords,
    expenses,
    expenseTotal: expenses.reduce((total, row) => total + row.amount, 0),
  }
}

// Sort names the way people expect (ignoring capital letters).

function byName<T extends { name: string }>(rows: T[]) {
  return [...rows].sort((a, b) => a.name.localeCompare(b.name))
}

// Load stock items and their categories.

export async function loadInventory(): Promise<{
  categories: InventoryCategory[]
  items: InventoryItem[]
}> {
  const store = await ready()

  return {
    categories: byName(await store.getAll<NamedRow>("inventoryCategories")),
    items: byName(await store.getAll<StoredInventoryItem>("inventoryItems")),
  }
}

// Add a new name to a list of categories, rejecting empty or repeated names.

async function addCategory(
  store: Store,
  table: "inventoryCategories" | "expenseCategories",
  rawName: string,
): Promise<NamedRow> {
  const name = rawName.trim()

  if (!name || name.length > 120) {
    throw new Error("Category name must be between 1 and 120 characters.")
  }

  const existing = await store.getAll<NamedRow>(table)

  if (existing.some((row) => row.name.toLowerCase() === name.toLowerCase())) {
    throw new Error("That category already exists.")
  }

  const category = {
    id: makeId(table === "expenseCategories" ? "EXC" : "INC"),
    name,
  }

  await store.put(table, category)

  return category
}

// Add an inventory category.

export async function addInventoryCategory(name: string) {
  return addCategory(await ready(), "inventoryCategories", name)
}

// Delete an inventory category, but only when no item is using it.
export async function removeInventoryCategory(categoryId: string) {
  const store = await ready()

  const category = await store.get<NamedRow>("inventoryCategories", categoryId)

  if (!category) throw new Error("That category was not found.")

  const inUse = (
    await store.getAll<StoredInventoryItem>("inventoryItems")
  ).filter((item) => item.categoryId === categoryId).length

  if (inUse > 0) {
    throw new Error(
      `Can't delete "${category.name}": it still has ${inUse} ${
        inUse === 1 ? "item" : "items"
      }. Delete ${inUse === 1 ? "that item" : "those items"} first.`,
    )
  }

  await store.remove("inventoryCategories", categoryId)
}

// Delete an inventory item. Past sales are not affected.
export async function removeInventoryItem(itemId: string) {
  const store = await ready()

  if (!(await store.get("inventoryItems", itemId))) {
    throw new Error("Inventory item was not found.")
  }

  await store.remove("inventoryItems", itemId)
}

// Add an inventory item after checking its details.

export async function addInventoryItem(
  item: Omit<InventoryItem, "id">,
): Promise<InventoryItem> {
  const store = await ready()

  const name = item.name.trim()

  const unit = item.unit.trim()

  if (
    !name ||
    name.length > 120 ||
    !item.categoryId ||
    !unit ||
    unit.length > 40
  ) {
    throw new Error("Enter a valid item name, category, and unit.")
  }

  const validCount = (value: number | null) =>
    value === null || (Number.isFinite(value) && value >= 0)

  if (!validCount(item.quantity) || !validCount(item.minimumStock)) {
    throw new Error("Stock quantities must be numbers of zero or greater.")
  }

  if (!(await store.get("inventoryCategories", item.categoryId))) {
    throw new Error("Selected inventory category is unavailable.")
  }

  const saved: StoredInventoryItem = {
    id: makeId("ITM"),
    name,
    categoryId: item.categoryId,
    unit,
    quantity: item.quantity,
    minimumStock: item.minimumStock,
  }

  await store.put("inventoryItems", saved)

  return saved
}

// Set the counted stock for one item.

export async function setInventoryQuantity(
  itemId: string,
  quantity: number,
): Promise<InventoryItem> {
  const store = await ready()

  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new Error("Stock quantity must be a number of zero or greater.")
  }

  const item = await store.get<StoredInventoryItem>("inventoryItems", itemId)

  if (!item) throw new Error("Inventory item was not found.")

  const updated = { ...item, quantity }

  await store.put("inventoryItems", updated)

  return updated
}

// Load expense categories and records, newest record first.

export async function loadExpenses(): Promise<{
  categories: ExpenseCategory[]
  records: ExpenseRecord[]
}> {
  const store = await ready()

  const records = (await store.getAll<StoredExpense>("expenses"))
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt),
    )
    .map(({ id, categoryId, date, amount, note }) => ({
      id,
      categoryId,
      date,
      amount,
      note,
    }))

  return {
    categories: byName(await store.getAll<NamedRow>("expenseCategories")),
    records,
  }
}

// Add an expense category.

export async function addExpenseCategory(name: string) {
  return addCategory(await ready(), "expenseCategories", name)
}

// Delete an expense category, but only when no expense record uses it.
export async function removeExpenseCategory(categoryId: string) {
  const store = await ready()

  const category = await store.get<NamedRow>("expenseCategories", categoryId)

  if (!category) throw new Error("That category was not found.")

  const inUse = (await store.getAll<StoredExpense>("expenses")).filter(
    (expense) => expense.categoryId === categoryId,
  ).length

  if (inUse > 0) {
    throw new Error(
      `Can't delete "${category.name}": it still has ${inUse} expense ${
        inUse === 1 ? "record" : "records"
      }. Delete ${inUse === 1 ? "that record" : "those records"} first.`,
    )
  }

  await store.remove("expenseCategories", categoryId)
}

// Delete one expense record, for example one entered by mistake.
export async function removeExpense(expenseId: string) {
  const store = await ready()

  if (!(await store.get("expenses", expenseId))) {
    throw new Error("Expense record was not found.")
  }

  await store.remove("expenses", expenseId)
}

// Add an expense after checking its category, date, and amount.

export async function addExpense(
  expense: Omit<ExpenseRecord, "id">,
): Promise<ExpenseRecord> {
  const store = await ready()

  if (!expense.categoryId) throw new Error("Choose an expense category.")

  if (!isRealDate(expense.date)) throw new Error("Enter a valid expense date.")

  if (!Number.isFinite(expense.amount) || expense.amount <= 0) {
    throw new Error("Expense amount must be greater than zero.")
  }

  const note = (expense.note ?? "").trim()

  if (note.length > 500) {
    throw new Error("Expense note must be 500 characters or fewer.")
  }

  if (!(await store.get("expenseCategories", expense.categoryId))) {
    throw new Error("Selected expense category is unavailable.")
  }

  const saved: StoredExpense = {
    id: makeId("EXP"),
    categoryId: expense.categoryId,
    date: expense.date,
    amount: expense.amount,
    note,
    createdAt: new Date().toISOString(),
  }

  await store.put("expenses", saved)

  return {
    id: saved.id,
    categoryId: saved.categoryId,
    date: saved.date,
    amount: saved.amount,
    note: saved.note,
  }
}

// ---- Backup, sample data, and reset ----

const dataStores = [
  "products",
  "sales",
  "inventoryCategories",
  "inventoryItems",
  "expenseCategories",
  "expenses",
] as const

// Create the text of a backup file with all saved data.

export async function exportBackup(): Promise<string> {
  const store = await ready()

  const data: Record<string, Row[]> = {}

  for (const name of dataStores) data[name] = await store.getAll(name)

  return JSON.stringify(
    {
      app: "cherry-water",
      version: 1,
      exportedAt: new Date().toISOString(),
      settings: await loadSettings(),
      data,
    },
    null,
    2,
  )
}

// Check the shape of a backup file and replace all current data with it.

export async function importBackup(text: string): Promise<void> {
  const store = await ready()

  let parsed: unknown

  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error("That file is not a valid backup.")
  }

  const backup = parsed as {
    app?: unknown
    version?: unknown
    // Files made before settings existed do not have this.
    settings?: Partial<AppSettings>
    data?: Record<string, unknown>
  }

  if (backup?.app !== "cherry-water" || backup.version !== 1 || !backup.data) {
    throw new Error("That file is not a Cherry Water backup.")
  }

  const data: Record<string, Row[]> = {}

  for (const name of dataStores) {
    const rows = backup.data[name]

    if (
      !Array.isArray(rows) ||
      rows.some((row) => typeof row?.id !== "string" || row.id === "")
    ) {
      throw new Error(`The backup is missing valid "${name}" data.`)
    }

    data[name] = (rows as Row[])
  }

  if (
    (data.products as StoredProduct[]).some(
      (product) =>
        typeof product.name !== "string" ||
        !Number.isFinite(product.price) ||
        product.price < 0,
    )
  ) {
    throw new Error("The backup contains a product that is not valid.")
  }

  const sales = data.sales as StoredSale[]

  if (
    sales.some(
      (sale) =>
        Number.isNaN(Date.parse(sale.soldAt)) ||
        !Number.isFinite(sale.totalAmount) ||
        !Array.isArray(sale.items),
    )
  ) {
    throw new Error("The backup contains a sale that is not valid.")
  }

  if (
    (data.expenses as StoredExpense[]).some(
      (expense) =>
        !isRealDate(expense.date) || !Number.isFinite(expense.amount),
    )
  ) {
    throw new Error("The backup contains an expense that is not valid.")
  }

  const settings = settingsFor(backup.settings ?? (await loadSettings()), data)

  await store.replaceAll({
    ...data,
    meta: [{ id: "seeded" }, { id: settingsId, ...settings } as Row],
  })

  // The data now matches the file we just read, so it counts as backed up.
  await markBackedUp()
}

// True when nothing has been entered yet, so replacing the data loses nothing.

export async function isEmpty(): Promise<boolean> {
  const store = await ready()

  const items = await store.getAll<StoredInventoryItem>("inventoryItems")

  if (items.some((item) => item.quantity !== null)) return false

  for (const name of ["sales", "expenses"] as const) {
    if ((await store.getAll(name)).length > 0) return false
  }

  // So do prices and settings that were changed.
  if (await store.get("meta", settingsId)) return false

  const usualPrices = new Map(seedProducts.map(({ id, price }) => [id, price]))

  if ((await loadProducts()).some(({ id, price }) => usualPrices.get(id) !== price)) return false

  // Items and categories that were added or deleted count as entered data too.
  const starting = freshData()

  for (const name of ["inventoryItems", "inventoryCategories", "expenseCategories"] as const) {
    const ids = (rows: Row[]) => rows.map((row) => row.id).sort().join("\n")

    if (ids(await store.getAll(name)) !== ids(starting[name])) return false
  }

  return true
}

// Replace everything with made-up demo sales, bills, and stock counts.

export async function loadSampleData(): Promise<void> {
  const store = await ready()

  const sample = buildSampleData(new Date())

  await store.replaceAll({
    ...freshData(),
    sales: sample.sales,
    expenses: sample.expenses,
    inventoryItems: sample.inventoryItems,
  })
}

// Erase everything, prices and settings included, and start again.

export async function resetAllData(): Promise<void> {
  const store = await ready()

  await store.replaceAll(freshData())
}

// ---- Backup reminder ----

// The shop closes at 5:30 PM. After that, unsaved changes trigger a reminder.
const closingHour = 17

const closingMinute = 30

export type BackupStatus = {
  lastBackupAt: string | null
  lastChangeAt: string | null
  // The first change that is not backed up yet, or null when that is not known.
  changesSince?: string | null
  hasData: boolean
  snoozedUntil: string | null
}

// Read when the last backup and the last change happened.
export async function getBackupStatus(): Promise<BackupStatus> {
  const store = await ready()

  const meta = async (id: string) =>
    (await store.get<Row & { at?: string; since?: string; until?: string }>("meta", id)) ?? null

  const hasData =
    (await store.getAll("sales")).length > 0 ||
    (await store.getAll("expenses")).length > 0

  return {
    lastBackupAt: (await meta("lastBackup"))?.at ?? null,
    lastChangeAt: (await meta("lastChange"))?.at ?? null,
    changesSince: (await meta("lastChange"))?.since ?? null,
    hasData,
    snoozedUntil: (await meta("snooze"))?.until ?? null,
  }
}

// Why the backup reminder is showing, or null when it should stay hidden.
export type BackupReminder = "closing" | "overdue" | null

// Decide if the backup reminder should show right now. There must be changes that
// are not backed up, and the reminder must not be snoozed. Then it shows after
// closing time ("closing"), or when some of the changes are from an earlier day
// ("overdue"). New sales do not hide an overdue reminder; only a backup does.
export function backupReminder(
  status: BackupStatus,
  now: Date = new Date(),
): BackupReminder {
  if (!status.hasData || !status.lastChangeAt) return null

  const unsaved = !status.lastBackupAt || status.lastChangeAt > status.lastBackupAt

  if (!unsaved) return null

  if (status.snoozedUntil && now < new Date(status.snoozedUntil)) return null

  const closing = new Date(now)

  closing.setHours(closingHour, closingMinute, 0, 0)

  const startOfToday = new Date(now)

  startOfToday.setHours(0, 0, 0, 0)

  if (new Date(status.changesSince ?? status.lastChangeAt) < startOfToday) return "overdue"

  return now >= closing ? "closing" : null
}

// Tell the app a backup was just saved, so the reminder goes away.
export async function markBackedUp(): Promise<void> {
  const store = await ready()

  await store.put("meta", { id: "lastBackup", at: new Date().toISOString() } as Row)

  await store.remove("meta", "snooze")

  if (typeof window !== "undefined") window.dispatchEvent(new Event("cw-backup-changed"))
}

// Hide the reminder for a while ("Remind me later").
export async function snoozeBackupReminder(minutes = 60): Promise<void> {
  const store = await ready()

  const until = new Date(Date.now() + minutes * 60_000).toISOString()

  await store.put("meta", { id: "snooze", until } as Row)

  if (typeof window !== "undefined") window.dispatchEvent(new Event("cw-backup-changed"))
}
