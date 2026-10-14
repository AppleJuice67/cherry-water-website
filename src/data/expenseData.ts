import type { ExpenseCategory } from "../types";

// Temporary frontend data. Replace with SQLite-backed API data later.
export const initialExpenseCategories: ExpenseCategory[] = [
  { id: "joy-dishwashing-liquid", name: "Joy Dishwashing Liquid" },
  { id: "motorcycle-gas", name: "Motorcycle Gas" },
  { id: "water-bill", name: "Water Bill" },
  { id: "electricity-bill", name: "Electricity Bill" },
  { id: "rent", name: "Rent" },
];

export const expenseDemoToday = "2026-10-14";
