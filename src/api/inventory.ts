import type { InventoryCategory, InventoryItem } from "../types";

export type InventoryData = {
  categories: InventoryCategory[];
  items: InventoryItem[];
};

async function readError(response: Response, fallback: string) {
  const body = await response.json() as { error?: string };
  return body.error ?? `${fallback} (HTTP ${response.status}).`;
}

// Load inventory records from SQLite so stock counts survive page reloads.
export async function getInventory(signal?: AbortSignal): Promise<InventoryData> {
  const response = await fetch("/api/inventory", { signal });

  if (!response.ok) {
    throw new Error(await readError(response, "Could not load inventory"));
  }

  return response.json() as Promise<InventoryData>;
}

export async function createInventoryItem(
  item: Omit<InventoryItem, "id">,
): Promise<InventoryItem> {
  const response = await fetch("/api/inventory", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(item),
  });

  if (!response.ok) {
    throw new Error(await readError(response, "Could not add inventory item"));
  }

  return response.json() as Promise<InventoryItem>;
}

export async function createInventoryCategory(name: string): Promise<InventoryCategory> {
  const response = await fetch("/api/inventory-categories", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
  });

  if (!response.ok) {
    throw new Error(await readError(response, "Could not add inventory category"));
  }

  return response.json() as Promise<InventoryCategory>;
}

// Save a quantity change before updating the displayed inventory state.
export async function updateInventoryQuantity(itemId: string, quantity: number): Promise<InventoryItem> {
  const response = await fetch(`/api/inventory/${encodeURIComponent(itemId)}/quantity`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ quantity }),
  });

  if (!response.ok) {
    throw new Error(await readError(response, "Could not save stock quantity"));
  }

  return response.json() as Promise<InventoryItem>;
}
