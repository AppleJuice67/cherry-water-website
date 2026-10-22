export type Page = "Dashboard" | "New Order" | "Sales History" | "Inventory" | "Expenses";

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
  paymentMethod: "Cash" | "GCash";
  amount: number;
  status: "Paid" | "Refunded";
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
