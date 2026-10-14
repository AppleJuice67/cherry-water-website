import { lazy, Suspense, useState } from "react";
import AppLayout from "./components/AppLayout";
import Dashboard from "./pages/Dashboard";
import { initialInventoryCategories, initialInventoryItems } from "./data/inventoryData";
import { demoToday, salesHistory as initialSalesHistory } from "./data/salesHistoryData";
import { initialExpenseCategories } from "./data/expenseData";
import type {
  ExpenseCategory,
  ExpenseRecord,
  InventoryCategory,
  InventoryItem,
  Page,
  SalesRecord,
} from "./types";

const Expenses = lazy(() => import("./pages/Expenses"));
const Inventory = lazy(() => import("./pages/Inventory"));
const NewOrder = lazy(() => import("./pages/NewOrder"));
const SalesHistory = lazy(() => import("./pages/SalesHistory"));

export default function App() {
  const [page, setPage] = useState<Page>("Dashboard");
  const [salesRecords, setSalesRecords] = useState<SalesRecord[]>(initialSalesHistory);
  const [inventoryCategories, setInventoryCategories] = useState<InventoryCategory[]>(initialInventoryCategories);
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>(initialInventoryItems);
  const [expenseCategories, setExpenseCategories] = useState<ExpenseCategory[]>(initialExpenseCategories);
  const [expenseRecords, setExpenseRecords] = useState<ExpenseRecord[]>([]);

  function completeOrder(record: Omit<SalesRecord, "id">) {
    setSalesRecords((currentRecords) => {
      const latestId = currentRecords.reduce(
        (highest, current) => Math.max(highest, Number(current.id.replace("CW-", ""))),
        0,
      );
      return [{ ...record, id: `CW-${latestId + 1}`, date: demoToday }, ...currentRecords];
    });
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

  function addExpenseCategory(name: string) {
    setExpenseCategories((current) => [
      ...current,
      { id: `expense-category-${Date.now()}-${current.length}`, name },
    ]);
  }

  function addExpense(expense: Omit<ExpenseRecord, "id">) {
    setExpenseRecords((current) => [
      { ...expense, id: `expense-${Date.now()}-${current.length}` },
      ...current,
    ]);
  }

  const dashboardExpenses = expenseRecords
    .filter((expense) => expense.date === demoToday)
    .reduce<{ name: string; amount: number }[]>((totals, expense) => {
      const categoryName = expenseCategories.find((category) => category.id === expense.categoryId)?.name ?? "Other";
      const existing = totals.find((total) => total.name === categoryName);
      if (existing) existing.amount += expense.amount;
      else totals.push({ name: categoryName, amount: expense.amount });
      return totals;
    }, []);
  const dashboardExpenseTotal = dashboardExpenses.reduce((total, expense) => total + expense.amount, 0);

  return (
    <AppLayout page={page} onNavigate={setPage}>
      <Suspense fallback={<main className="page-content">Loading page...</main>}>
        {page === "Dashboard" ? (
          <Dashboard
            onNewOrder={() => setPage("New Order")}
            onViewSalesHistory={() => setPage("Sales History")}
            onViewInventory={() => setPage("Inventory")}
            onViewExpenses={() => setPage("Expenses")}
            salesRecords={salesRecords}
            inventoryItems={inventoryItems}
            dailyExpenses={dashboardExpenses}
            expenseTotal={dashboardExpenseTotal}
          />
        ) : page === "New Order" ? (
          <NewOrder onCompleteOrder={completeOrder} />
        ) : page === "Sales History" ? (
          <SalesHistory records={salesRecords} />
        ) : page === "Inventory" ? (
          <Inventory
            items={inventoryItems}
            categories={inventoryCategories}
            onAddItem={addInventoryItem}
            onAddCategory={addInventoryCategory}
            onUpdateQuantity={updateInventoryQuantity}
          />
        ) : (
          <Expenses
            categories={expenseCategories}
            records={expenseRecords}
            onAddCategory={addExpenseCategory}
            onAddExpense={addExpense}
          />
        )}
      </Suspense>
    </AppLayout>
  );
}
