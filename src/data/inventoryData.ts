import type { InventoryCategory, InventoryItem } from "../types";

// Temporary frontend data. Replace with SQLite-backed API data later.
export const initialInventoryCategories: InventoryCategory[] = [
  { id: "containers", name: "Containers" },
  { id: "cleaning-supplies", name: "Cleaning Supplies" },
];

export const initialInventoryItems: InventoryItem[] = [
  {
    id: "water-gallon-container",
    name: "Water Gallon Container",
    categoryId: "containers",
    unit: "pieces",
    quantity: null,
    minimumStock: null,
  },
  {
    id: "joy-dishwashing-liquid",
    name: "Joy Dishwashing Liquid",
    categoryId: "cleaning-supplies",
    unit: "pieces",
    quantity: null,
    minimumStock: null,
  },
];
