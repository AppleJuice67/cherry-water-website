import type { SalesRecord } from "../types";

// Temporary frontend data. Replace this source with SQLite-backed API results later.
export const demoToday = "2026-10-14";

export const salesHistory: SalesRecord[] = [
  { id: "CW-1048", date: "2026-10-14", time: "4:24 PM", customer: "Ana Santos", refills: 4, paymentMethod: "GCash", amount: 160, status: "Paid" },
  { id: "CW-1047", date: "2026-10-14", time: "4:18 PM", customer: "Walk-in customer", refills: 2, paymentMethod: "Cash", amount: 80, status: "Paid" },
  { id: "CW-1046", date: "2026-10-14", time: "4:05 PM", customer: "Rico Dela Cruz", refills: 3, paymentMethod: "Cash", amount: 120, status: "Paid" },
  { id: "CW-1045", date: "2026-10-14", time: "3:52 PM", customer: "Walk-in customer", refills: 1, paymentMethod: "GCash", amount: 40, status: "Paid" },
  { id: "CW-1044", date: "2026-10-14", time: "3:41 PM", customer: "Rose Eatery", refills: 5, paymentMethod: "Cash", amount: 200, status: "Paid" },
  { id: "CW-1043", date: "2026-10-13", time: "5:12 PM", customer: "Walk-in customer", refills: 2, paymentMethod: "Cash", amount: 80, status: "Paid" },
  { id: "CW-1042", date: "2026-10-13", time: "4:36 PM", customer: "Lina's Kitchen", refills: 6, paymentMethod: "GCash", amount: 240, status: "Paid" },
  { id: "CW-1041", date: "2026-10-12", time: "2:08 PM", customer: "Walk-in customer", refills: 3, paymentMethod: "Cash", amount: 120, status: "Refunded" },
  { id: "CW-1040", date: "2026-10-11", time: "11:25 AM", customer: "Marco Villanueva", refills: 4, paymentMethod: "Cash", amount: 160, status: "Paid" },
  { id: "CW-1039", date: "2026-10-09", time: "9:42 AM", customer: "Walk-in customer", refills: 1, paymentMethod: "GCash", amount: 40, status: "Paid" },
];
