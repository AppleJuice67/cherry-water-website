import { lazy, Suspense, useEffect, useState } from "react"

import { Skeleton } from "@mui/material"

import AppLayout from "./components/AppLayout"

import SettingsDialog from "./components/SettingsDialog"

import { loadProducts, loadSettings } from "./db/service"

import Dashboard from "./pages/Dashboard"

import {
  getDashboardData,
  type DashboardData,
  type DashboardRange,
} from "./api/dashboard"

import {
  createSale,
  deleteSaleRecord,
  getSalesHistory,
  markSalePaidRecord,
  voidSaleRecord,
} from "./api/sales"

import {
  createExpense,
  createExpenseCategory,
  deleteExpense,
  deleteExpenseCategory,
  getExpenses,
} from "./api/expenses"

import {
  createInventoryCategory,
  createInventoryItem,
  deleteInventoryCategory,
  deleteInventoryItem,
  getInventory,
  updateInventoryQuantity as saveInventoryQuantity,
} from "./api/inventory"

import { getCustomerNames } from "./data/salesSummaries"

import { useToday } from "./hooks/useToday"

import type {
  AppSettings,
  ExpenseCategory,
  ExpenseRecord,
  InventoryCategory,
  InventoryItem,
  OrderItem,
  Page,
  Product,
  SalesRecord,
} from "./types"

const Expenses = lazy(() => import("./pages/Expenses"))

const Inventory = lazy(() => import("./pages/Inventory"))

const NewOrder = lazy(() => import("./pages/NewOrder"))

const SalesHistory = lazy(() => import("./pages/SalesHistory"))

const pageRoutes: Record<Page, string> = {
  Dashboard: "dashboard",

  "New Order": "new-order",

  "Sales History": "sales-history",

  Inventory: "inventory",

  Expenses: "expenses",
}

// Resolve known hash routes so the active page survives reloads and supports direct links.

function getPageFromHash(): Page {
  const route = window.location.hash.replace(/^#\/?/, "")

  return (
    Object.entries(pageRoutes).find(
      ([, path]) => path === route,
    )?.[0] as Page | undefined ?? "Dashboard"
  )
}

export default function App() {
  const today = useToday()

  const [page, setPage] = useState<Page>(getPageFromHash)

  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null)

  const [dashboardRange, setDashboardRange] = useState<DashboardRange>("today")

  const [dashboardDate, setDashboardDate] = useState(today)

  const [dashboardError, setDashboardError] = useState("")

  const [isDashboardLoading, setIsDashboardLoading] = useState(true)

  const [dashboardLoadAttempt, setDashboardLoadAttempt] = useState(0)

  const [salesRecords, setSalesRecords] = useState<SalesRecord[]>([])

  const [isSalesLoading, setIsSalesLoading] = useState(false)

  const [salesError, setSalesError] = useState("")

  const [salesLoadAttempt, setSalesLoadAttempt] = useState(0)

  const [products, setProducts] = useState<Product[] | null>(null)

  const [productsError, setProductsError] = useState("")

  const [productsLoadAttempt, setProductsLoadAttempt] = useState(0)

  const [settings, setSettings] = useState<AppSettings | null>(null)

  const [settingsOpen, setSettingsOpen] = useState(false)

  const [inventoryCategories, setInventoryCategories] =
    useState<InventoryCategory[]>([])

  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([])

  const [isInventoryLoading, setIsInventoryLoading] = useState(false)

  const [inventoryError, setInventoryError] = useState("")

  const [inventoryLoadAttempt, setInventoryLoadAttempt] = useState(0)

  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategory[]>(
    [],
  )

  const [expenseRecords, setExpenseRecords] = useState<ExpenseRecord[]>([])

  const [isExpensesLoading, setIsExpensesLoading] = useState(false)

  const [expensesError, setExpensesError] = useState("")

  const [expensesLoadAttempt, setExpensesLoadAttempt] = useState(0)

  // Keep the rendered page synchronized with refreshes and browser back/forward navigation.

  useEffect(() => {
    function syncPageFromHash() {
      const currentPage = getPageFromHash()

      setPage(currentPage)

      const expectedHash = `#/${pageRoutes[currentPage]}`

      if (window.location.hash !== expectedHash) {
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${window.location.search}${expectedHash}`,
        )
      }
    }

    syncPageFromHash()

    window.addEventListener("hashchange", syncPageFromHash)

    return () => window.removeEventListener("hashchange", syncPageFromHash)
  }, [])

  // Start every page at the top, not where the last one was scrolled to.

  useEffect(() => {
    // Keep the braces: scrollTo returns a promise in newer browsers, and React would
    // take a returned value for a clean-up function.
    window.scrollTo(0, 0)
  }, [page])

  // Change the hash so navigation is shareable and browser history works.

  function navigateToPage(nextPage: Page) {
    const nextHash = `#/${pageRoutes[nextPage]}`

    if (window.location.hash === nextHash) {
      setPage(nextPage)

      return
    }

    window.location.hash = nextHash
  }

  // When a new day starts, move the "today" dashboard to the new date.

  useEffect(() => {
    if (dashboardRange === "today") setDashboardDate(today)
  }, [today, dashboardRange])

  // Load dashboard summaries again whenever the selected period, the date, or the day changes.

  useEffect(() => {
    if (page !== "Dashboard") return

    const controller = new AbortController()

    setIsDashboardLoading(true)

    setDashboardError("")

    getDashboardData(dashboardRange, dashboardDate, controller.signal)

      .then((data) => {
        // Ignore an answer for a period that is no longer selected.
        if (!controller.signal.aborted) setDashboardData(data)
      })

      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        setDashboardError(
          error instanceof Error
            ? error.message
            : "Could not load dashboard data.",
        )
      })

      .finally(() => {
        if (!controller.signal.aborted) setIsDashboardLoading(false)
      })

    return () => controller.abort()
  }, [page, dashboardLoadAttempt, dashboardRange, dashboardDate, today])

  // Read the products and prices from this device whenever New Order is opened.

  useEffect(() => {
    if (page !== "New Order") return

    let active = true

    setProductsError("")

    loadProducts()

      .then((loaded) => {
        if (active) setProducts(loaded)
      })

      .catch((error: unknown) => {
        if (active) {
          setProductsError(
            error instanceof Error ? error.message : "Could not load the products.",
          )
        }
      })

    return () => {
      active = false
    }
  }, [page, productsLoadAttempt])

  // Load the full saved transaction list when Sales History becomes active.

  useEffect(() => {
    if (page !== "Sales History" && page !== "New Order") return

    const controller = new AbortController()

    setIsSalesLoading(true)

    setSalesError("")

    getSalesHistory(controller.signal)

      .then(setSalesRecords)

      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        setSalesError(
          error instanceof Error
            ? error.message
            : "Could not load sales history.",
        )
      })

      .finally(() => {
        if (!controller.signal.aborted) setIsSalesLoading(false)
      })

    return () => controller.abort()
  }, [page, salesLoadAttempt])

  // Refresh stock and categories whenever Inventory is opened.

  useEffect(() => {
    if (page !== "Inventory") return

    const controller = new AbortController()

    setIsInventoryLoading(true)

    setInventoryError("")

    Promise.all([getInventory(controller.signal), loadSettings()])

      .then(([{ categories, items }, loadedSettings]) => {
        setSettings(loadedSettings)

        setInventoryCategories(categories)

        setInventoryItems(items)
      })

      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        setInventoryError(
          error instanceof Error ? error.message : "Could not load inventory.",
        )
      })

      .finally(() => {
        if (!controller.signal.aborted) setIsInventoryLoading(false)
      })

    return () => controller.abort()
  }, [page, inventoryLoadAttempt])

  // Load expense categories and records when the Expenses page is opened.

  useEffect(() => {
    if (page !== "Expenses") return

    const controller = new AbortController()

    setIsExpensesLoading(true)

    setExpensesError("")

    Promise.all([getExpenses(controller.signal), loadSettings()])

      .then(([{ categories, records }, loadedSettings]) => {
        setSettings(loadedSettings)

        setExpenseCategories(categories)

        setExpenseRecords(records)
      })

      .catch((error: unknown) => {
        if (controller.signal.aborted) return

        setExpensesError(
          error instanceof Error ? error.message : "Could not load expenses.",
        )
      })

      .finally(() => {
        if (!controller.signal.aborted) setIsExpensesLoading(false)
      })

    return () => controller.abort()
  }, [page, expensesLoadAttempt])

  // Save a completed sale and keep the in-memory history current.

  async function completeOrder(
    items: OrderItem[],
    customer: string,
    paid: boolean,
  ) {
    try {
      const sale = await createSale({ items, customer, paid })

      setSalesRecords((current) => [sale, ...current])
    } catch (error) {
      // The order may have been refused because a price changed in another tab. Show
      // the current prices, so the cashier can check the new total.
      setProducts(await loadProducts().catch(() => products))

      throw error
    }
  }

  // Persist a new inventory item before adding it to the current view.

  async function addInventoryItem(item: Omit<InventoryItem, "id">) {
    const createdItem = await createInventoryItem(item)

    setInventoryItems((current) => [...current, createdItem])
  }

  // Persist a new category before making it available to inventory forms.

  async function addInventoryCategory(name: string) {
    const category = await createInventoryCategory(name)

    setInventoryCategories((current) => [...current, category])
  }

  // Remove a category from the view only after it was deleted from storage.
  async function removeInventoryCategory(categoryId: string) {
    await deleteInventoryCategory(categoryId)

    setInventoryCategories((current) =>
      current.filter((category) => category.id !== categoryId),
    )
  }

  // Remove an item from the view only after it was deleted from storage.
  async function removeInventoryItem(itemId: string) {
    await deleteInventoryItem(itemId)

    setInventoryItems((current) => current.filter((item) => item.id !== itemId))
  }

  // Update displayed stock only after the database confirms the change.

  async function updateInventoryQuantity(itemId: string, quantity: number) {
    const updatedItem = await saveInventoryQuantity(itemId, quantity)

    setInventoryItems((current) =>
      current.map((item) => (item.id === itemId ? updatedItem : item)),
    )
  }

  // Persist a new expense category and update the active page state.

  async function addExpenseCategory(name: string) {
    const category = await createExpenseCategory(name)

    setExpenseCategories((current) => [...current, category])
  }

  // Save a new expense and prepend it to the current records.

  async function addExpense(expense: Omit<ExpenseRecord, "id">) {
    const record = await createExpense(expense)

    setExpenseRecords((current) => [record, ...current])
  }

  // Remove a category from the view only after it was deleted from storage.
  async function removeExpenseCategory(categoryId: string) {
    await deleteExpenseCategory(categoryId)

    setExpenseCategories((current) =>
      current.filter((category) => category.id !== categoryId),
    )
  }

  // Remove a record from the view only after it was deleted from storage.
  async function removeExpense(expenseId: string) {
    await deleteExpense(expenseId)

    setExpenseRecords((current) =>
      current.filter((record) => record.id !== expenseId),
    )
  }

  // Mark a sale as voided and show the updated row.
  async function voidSale(saleId: string) {
    const voided = await voidSaleRecord(saleId)

    setSalesRecords((current) =>
      current.map((record) => (record.id === saleId ? voided : record)),
    )
  }

  // Mark an unpaid sale as paid and show the updated row.
  async function markSalePaid(saleId: string) {
    const paid = await markSalePaidRecord(saleId)

    setSalesRecords((current) =>
      current.map((record) => (record.id === saleId ? paid : record)),
    )
  }

  // Remove a voided sale from the list after it was deleted from storage.
  async function deleteSale(saleId: string) {
    await deleteSaleRecord(saleId)

    setSalesRecords((current) =>
      current.filter((record) => record.id !== saleId),
    )
  }

  return (
    <AppLayout
      page={page}
      onNavigate={navigateToPage}
      onOpenSettings={() => setSettingsOpen(true)}
    >
      <Suspense
        fallback={
          <main className="page-content" role="status">
            {Array.from({ length: 5 }, (_, index) => (
              <Skeleton key={index} variant="rounded" height={48} />
            ))}
          </main>
        }
      >
        <div key={page} className="page-enter">
        {page === "Dashboard" ? (
          isDashboardLoading ? (
            <main className="page-content" role="status">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} variant="rounded" height={48} />
              ))}
            </main>
          ) : dashboardError ? (
            <main className="page-content">
              <p role="alert">{dashboardError}</p>
              <button
                className="text-button f-semibold"
                onClick={() => {
                  setDashboardError("")

                  setIsDashboardLoading(true)

                  setDashboardLoadAttempt((attempt) => attempt + 1)
                }}
              >
                Try again
              </button>
            </main>
          ) : dashboardData ? (
            <Dashboard
              onNewOrder={() => navigateToPage("New Order")}
              onViewSalesHistory={() => navigateToPage("Sales History")}
              onViewExpenses={() => navigateToPage("Expenses")}
              dateRange={dashboardRange}
              onDateRangeChange={setDashboardRange}
              selectedDate={dashboardDate}
              onSelectedDateChange={setDashboardDate}
              today={dashboardData.today}
              salesRecords={dashboardData.salesRecords}
              expenses={dashboardData.expenses}
              expenseTotal={dashboardData.expenseTotal}
            />
          ) : null
        ) : page === "New Order" ? (
          productsError ? (
            <main className="page-content">
              <p role="alert">{productsError}</p>
              <button
                className="text-button f-semibold"
                onClick={() => setProductsLoadAttempt((attempt) => attempt + 1)}
              >
                Try again
              </button>
            </main>
          ) : products ? (
            <NewOrder
              products={products}
              onCompleteOrder={completeOrder}
              onEditPrices={() => setSettingsOpen(true)}
              customerNames={getCustomerNames(salesRecords)}
            />
          ) : (
            <main className="page-content" role="status">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} variant="rounded" height={48} />
              ))}
            </main>
          )
        ) : page === "Sales History" ? (
          isSalesLoading ? (
            <main className="page-content" role="status">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} variant="rounded" height={48} />
              ))}
            </main>
          ) : salesError ? (
            <main className="page-content">
              <p role="alert">{salesError}</p>
              <button
                className="text-button f-semibold"
                onClick={() => {
                  setSalesError("")

                  setIsSalesLoading(true)

                  setSalesLoadAttempt((attempt) => attempt + 1)
                }}
              >
                Try again
              </button>
            </main>
          ) : (
            <SalesHistory
              records={salesRecords}
              today={today}
              onVoidSale={voidSale}
              onDeleteSale={deleteSale}
              onMarkPaid={markSalePaid}
            />
          )
        ) : page === "Inventory" ? (
          isInventoryLoading ? (
            <main className="page-content" role="status">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} variant="rounded" height={48} />
              ))}
            </main>
          ) : inventoryError ? (
            <main className="page-content">
              <p role="alert">{inventoryError}</p>
              <button
                className="text-button f-semibold"
                onClick={() => {
                  setInventoryError("")

                  setIsInventoryLoading(true)

                  setInventoryLoadAttempt((attempt) => attempt + 1)
                }}
              >
                Try again
              </button>
            </main>
          ) : (
            <Inventory
              items={inventoryItems}
              categories={inventoryCategories}
              containerItemId={settings?.containerItemId ?? null}
              onAddItem={addInventoryItem}
              onAddCategory={addInventoryCategory}
              onUpdateQuantity={updateInventoryQuantity}
              onDeleteItem={removeInventoryItem}
              onDeleteCategory={removeInventoryCategory}
            />
          )
        ) : expensesError ? (
          <main className="page-content">
            <p role="alert">{expensesError}</p>
            <button
              className="text-button f-semibold"
              onClick={() => {
                setExpensesError("")

                setIsExpensesLoading(true)

                setExpensesLoadAttempt((attempt) => attempt + 1)
              }}
            >
              Try again
            </button>
          </main>
        ) : (
          <Expenses
            categories={expenseCategories}
            records={expenseRecords}
            settings={settings}
            onOpenSettings={() => setSettingsOpen(true)}
            onAddCategory={addExpenseCategory}
            onAddExpense={addExpense}
            onDeleteCategory={removeExpenseCategory}
            onDeleteExpense={removeExpense}
            isLoading={isExpensesLoading}
          />
        )}
        </div>
      </Suspense>
      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onSaved={(saved) => {
          setProducts(saved.products)

          setSettings(saved.settings)
        }}
      />
    </AppLayout>
  )
}
