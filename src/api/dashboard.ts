import type { ExpenseRow, SalesRecord } from "../types";

export type DashboardRange = "today" | "7days" | "all" | "date";

export type DashboardData = {
  today: string;
  salesRecords: SalesRecord[];
  expenses: ExpenseRow[];
  expenseTotal: number;
};

// Fetch the dashboard data already filtered to the selected date range.
export async function getDashboardData(
  range: DashboardRange,
  date: string,
  signal?: AbortSignal,
): Promise<DashboardData> {
  const response = await fetch(`/api/dashboard?range=${range}&date=${encodeURIComponent(date)}`, { signal });

  if (!response.ok) {
    throw new Error(`Could not load dashboard data (HTTP ${response.status}).`);
  }

  return response.json() as Promise<DashboardData>;
}
