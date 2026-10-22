import type { ExpenseCategory, ExpenseRecord } from "../types";

export type ExpensesData = {
  categories: ExpenseCategory[];
  records: ExpenseRecord[];
};

async function readError(response: Response, fallback: string) {
  const body = await response.json() as { error?: string };
  return body.error ?? `${fallback} (HTTP ${response.status}).`;
}

export async function getExpenses(signal?: AbortSignal): Promise<ExpensesData> {
  const response = await fetch("/api/expenses", { signal });

  if (!response.ok) {
    throw new Error(await readError(response, "Could not load expenses"));
  }

  return response.json() as Promise<ExpensesData>;
}

export async function createExpense(
  expense: Omit<ExpenseRecord, "id">,
): Promise<ExpenseRecord> {
  const response = await fetch("/api/expenses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(expense),
  });

  if (!response.ok) {
    throw new Error(await readError(response, "Could not save expense"));
  }

  return response.json() as Promise<ExpenseRecord>;
}

export async function createExpenseCategory(name: string): Promise<ExpenseCategory> {
  const response = await fetch("/api/expense-categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    throw new Error(await readError(response, "Could not save expense category"));
  }

  return response.json() as Promise<ExpenseCategory>;
}
