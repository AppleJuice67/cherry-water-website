import type { ExpenseCategory, ExpenseRecord } from "../types"

import {
  addExpense,
  addExpenseCategory,
  loadExpenses,
  removeExpense,
  removeExpenseCategory,
} from "../db/service"

export type ExpensesData = {
  categories: ExpenseCategory[]

  records: ExpenseRecord[]
}

// Load expense categories and records.

export async function getExpenses(
  _signal?: AbortSignal,
): Promise<ExpensesData> {
  return loadExpenses()
}

// Save a new expense.

export async function createExpense(
  expense: Omit<ExpenseRecord, "id">,
): Promise<ExpenseRecord> {
  return addExpense(expense)
}

// Add an expense category.

export async function createExpenseCategory(
  name: string,
): Promise<ExpenseCategory> {
  return addExpenseCategory(name)
}

// Delete an expense category that has no records.
export async function deleteExpenseCategory(categoryId: string): Promise<void> {
  return removeExpenseCategory(categoryId)
}

// Delete one expense record.
export async function deleteExpense(expenseId: string): Promise<void> {
  return removeExpense(expenseId)
}
