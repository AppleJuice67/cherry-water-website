import type { ExpenseRow, InventoryItem, SalesRecord } from "../types";

export type DashboardData = {
  today: string;
  salesRecords: SalesRecord[];
  inventoryItems: InventoryItem[];
  dailyExpenses: ExpenseRow[];
  expenseTotal: number;
};

// Fetch the data needed to render the dashboard from the API.
export async function getDashboardData(signal?: AbortSignal): Promise<DashboardData> {
  const response = await fetch("/api/dashboard", { signal });

  if (!response.ok) {
    throw new Error(`Could not load dashboard data (HTTP ${response.status}).`);
  }

  return response.json() as Promise<DashboardData>;
}
