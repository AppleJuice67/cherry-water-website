import { lazy, Suspense, useEffect, useState } from "react";
import AppLayout from "./components/AppLayout";
import Dashboard from "./pages/Dashboard";
import { getDashboardData, type DashboardData, type DashboardRange } from "./api/dashboard";
import { createSale, getSalesHistory } from "./api/sales";
import { createExpense, createExpenseCategory, getExpenses } from "./api/expenses";
import { initialInventoryCategories, initialInventoryItems } from "./data/inventoryData";
import type {
  ExpenseCategory,
  ExpenseRecord,
  InventoryCategory,
  InventoryItem,
  OrderItem,
  Page,
  SalesRecord,
} from "./types";

const Expenses = lazy(() => import("./pages/Expenses"));
const Inventory = lazy(() => import("./pages/Inventory"));
const NewOrder = lazy(() => import("./pages/NewOrder"));
const SalesHistory = lazy(() => import("./pages/SalesHistory"));

// Format local calendar dates the same way as the date input and API.
function getLocalDateString() {
  const localDate = new Date();
  return [
    localDate.getFullYear(),
    String(localDate.getMonth() + 1).padStart(2, "0"),
    String(localDate.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function App() {
  const [page, setPage] = useState<Page>("Dashboard");
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [dashboardRange, setDashboardRange] = useState<DashboardRange>("today");
  const [dashboardDate, setDashboardDate] = useState(getLocalDateString);
  const [dashboardError, setDashboardError] = useState("");
  const [isDashboardLoading, setIsDashboardLoading] = useState(true);
  const [dashboardLoadAttempt, setDashboardLoadAttempt] = useState(0);
  const [salesRecords, setSalesRecords] = useState<SalesRecord[]>([]);
  const [isSalesLoading, setIsSalesLoading] = useState(false);
  const [salesError, setSalesError] = useState("");
  const [salesLoadAttempt, setSalesLoadAttempt] = useState(0);
  const [inventoryCategories, setInventoryCategories] = useState<InventoryCategory[]>(initialInventoryCategories);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>(initialInventoryItems);
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategory[]>([]);
  const [expenseRecords, setExpenseRecords] = useState<ExpenseRecord[]>([]);
  const [isExpensesLoading, setIsExpensesLoading] = useState(false);
  const [expensesError, setExpensesError] = useState("");
  const [expensesLoadAttempt, setExpensesLoadAttempt] = useState(0);

  useEffect(() => {
    if (page !== "Dashboard") return;

    const controller = new AbortController();
    setIsDashboardLoading(true);
    setDashboardError("");

    getDashboardData(dashboardRange, dashboardDate, controller.signal)
      .then(setDashboardData)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setDashboardError(error instanceof Error ? error.message : "Could not load dashboard data.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsDashboardLoading(false);
      });

    return () => controller.abort();
  }, [page, dashboardLoadAttempt, dashboardRange, dashboardDate]);

  useEffect(() => {
    if (page !== "Sales History") return;

    const controller = new AbortController();
    setIsSalesLoading(true);
    setSalesError("");

    getSalesHistory(controller.signal)
      .then(setSalesRecords)
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setSalesError(error instanceof Error ? error.message : "Could not load sales history.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsSalesLoading(false);
      });

    return () => controller.abort();
  }, [page, salesLoadAttempt]);

  useEffect(() => {
    if (page !== "Expenses") return;

    const controller = new AbortController();
    setIsExpensesLoading(true);
    setExpensesError("");

    getExpenses(controller.signal)
      .then(({ categories, records }) => {
        setExpenseCategories(categories);
        setExpenseRecords(records);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setExpensesError(error instanceof Error ? error.message : "Could not load expenses.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsExpensesLoading(false);
      });

    return () => controller.abort();
  }, [page, expensesLoadAttempt]);

  async function completeOrder(items: OrderItem[], customer: string) {
    const sale = await createSale({ items, customer, paymentMethod: "Cash" });
    setSalesRecords((currentRecords) => [sale, ...currentRecords]);
    setPage("Sales History");
  }

  function addInventoryItem(item: Omit<InventoryItem, "id">) {
    setInventoryItems((current) => [
      ...current,
      { ...item, id: `inventory-${Date.now()}-${current.length}` },
    ]);
  }

  function addInventoryCategory(name: string) {
    setInventoryCategories((current) => [
      ...current,
      { id: `category-${Date.now()}-${current.length}`, name },
    ]);
  }

  function updateInventoryQuantity(itemId: string, quantity: number) {
    setInventoryItems((current) =>
      current.map((item) => item.id === itemId ? { ...item, quantity } : item),
    );
  }

  async function addExpenseCategory(name: string) {
    const category = await createExpenseCategory(name);
    setExpenseCategories((current) => [...current, category]);
  }

  async function addExpense(expense: Omit<ExpenseRecord, "id">) {
    const record = await createExpense(expense);
    setExpenseRecords((current) => [record, ...current]);
  }

  const currentDate = getLocalDateString();

  return (
    <AppLayout page={page} onNavigate={setPage}>
      <Suspense fallback={<main className="page-content">Loading page...</main>}>
        {page === "Dashboard" ? (
          isDashboardLoading ? (
            <main className="page-content" role="status">Loading dashboard data...</main>
          ) : dashboardError ? (
            <main className="page-content">
              <p role="alert">{dashboardError}</p>
              <button
                className="text-button f-semibold"
                onClick={() => {
                  setDashboardError("");
                  setIsDashboardLoading(true);
                  setDashboardLoadAttempt((attempt) => attempt + 1);
                }}
              >
                Try again
              </button>
            </main>
          ) : dashboardData ? (
            <Dashboard
              onNewOrder={() => setPage("New Order")}
              onViewSalesHistory={() => setPage("Sales History")}
              onViewExpenses={() => setPage("Expenses")}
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
          <NewOrder onCompleteOrder={completeOrder} />
        ) : page === "Sales History" ? (
          isSalesLoading ? (
            <main className="page-content" role="status">Loading sales history...</main>
          ) : salesError ? (
            <main className="page-content">
              <p role="alert">{salesError}</p>
              <button
                className="text-button f-semibold"
                onClick={() => {
                  setSalesError("");
                  setIsSalesLoading(true);
                  setSalesLoadAttempt((attempt) => attempt + 1);
                }}
              >
                Try again
              </button>
            </main>
          ) : (
            <SalesHistory records={salesRecords} today={dashboardData?.today ?? currentDate} />
          )
        ) : page === "Inventory" ? (
          <Inventory
            items={inventoryItems}
            categories={inventoryCategories}
            onAddItem={addInventoryItem}
            onAddCategory={addInventoryCategory}
            onUpdateQuantity={updateInventoryQuantity}
          />
        ) : expensesError ? (
          <main className="page-content">
            <p role="alert">{expensesError}</p>
            <button
              className="text-button f-semibold"
              onClick={() => {
                setExpensesError("");
                setIsExpensesLoading(true);
                setExpensesLoadAttempt((attempt) => attempt + 1);
              }}
            >
              Try again
            </button>
          </main>
        ) : (
          <Expenses
            categories={expenseCategories}
            records={expenseRecords}
            onAddCategory={addExpenseCategory}
            onAddExpense={addExpense}
            isLoading={isExpensesLoading}
          />
        )}
      </Suspense>
    </AppLayout>
  );
}
