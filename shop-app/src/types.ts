export type Page = "Dashboard" | "New Order" | "Sales History" | "Inventory" | "Expenses" | "Settings";

export type Product = {
  id: string;
  name: string;
  description: string;
  price: number;
};

// Which items and categories the app uses by itself. null means "none".
export type AppSettings = {
  // The stock item that goes down when a container is sold.
  containerItemId: string | null;
  // The expense categories in the monthly utility bill comparison.
  waterBillCategoryId: string | null;
  electricityBillCategoryId: string | null;
};

export type OrderItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  totalAmount?: number;
};

export type SalesRecord = {
  id: string;
  date: string;
  time: string;
  customer: string;
  refills: number;
  amount: number;
  status: "Paid" | "Unpaid" | "Refunded" | "Voided";
};

export type InventoryCategory = {
  id: string;
  name: string;
};

export type InventoryItem = {
  id: string;
  name: string;
  categoryId: string;
  unit: string;
  quantity: number | null;
  minimumStock: number | null;
};

export type ExpenseCategory = {
  id: string;
  name: string;
};

export type ExpenseRecord = {
  id: string;
  categoryId: string;
  date: string;
  amount: number;
  note: string;
};

export type ExpenseRow = {
  name: string;
  amount: number;
};
