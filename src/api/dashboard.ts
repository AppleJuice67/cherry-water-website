import type { ExpenseRow, SalesRecord } from "../types"

import { loadDashboard, type DashboardRange } from "../db/service"

export type { DashboardRange }

export type DashboardData = {
  // Today's date on this device (YYYY-MM-DD).
  today: string

  salesRecords: SalesRecord[]

  expenses: ExpenseRow[]

  expenseTotal: number
}

// Load sales and expense totals for the selected period.

export async function getDashboardData(
  range: DashboardRange,

  date: string,

  _signal?: AbortSignal,
): Promise<DashboardData> {
  return loadDashboard(range, date)
}
