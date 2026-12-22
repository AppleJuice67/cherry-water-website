import type { InventoryCategory, InventoryItem } from "../types"

import {
  addInventoryCategory,
  addInventoryItem,
  loadInventory,
  removeInventoryCategory,
  removeInventoryItem,
  setInventoryQuantity,
} from "../db/service"

export type InventoryData = {
  categories: InventoryCategory[]

  items: InventoryItem[]
}

// Load inventory categories and items.

export async function getInventory(
  _signal?: AbortSignal,
): Promise<InventoryData> {
  return loadInventory()
}

// Add an inventory item.

export async function createInventoryItem(
  item: Omit<InventoryItem, "id">,
): Promise<InventoryItem> {
  return addInventoryItem(item)
}

// Add an inventory category.

export async function createInventoryCategory(
  name: string,
): Promise<InventoryCategory> {
  return addInventoryCategory(name)
}

// Save a counted stock quantity.

export async function updateInventoryQuantity(
  itemId: string,

  quantity: number,
): Promise<InventoryItem> {
  return setInventoryQuantity(itemId, quantity)
}

// Delete an empty inventory category.
export async function deleteInventoryCategory(
  categoryId: string,
): Promise<void> {
  return removeInventoryCategory(categoryId)
}

// Delete an inventory item.
export async function deleteInventoryItem(itemId: string): Promise<void> {
  return removeInventoryItem(itemId)
}
