import type { OrderItem, SalesRecord } from "../types";

type CreateSaleRequest = {
  customer: string;
  paymentMethod: "Cash" | "GCash";
  items: OrderItem[];
};

// Load every saved sale so Sales History remains populated after a reload.
export async function getSalesHistory(signal?: AbortSignal): Promise<SalesRecord[]> {
  const response = await fetch("/api/sales", { signal });

  if (!response.ok) {
    throw new Error(`Could not load sales history (HTTP ${response.status}).`);
  }

  return response.json() as Promise<SalesRecord[]>;
}

// Send an order to the API, where standard prices are checked against SQLite.
export async function createSale(order: CreateSaleRequest): Promise<SalesRecord> {
  const response = await fetch("/api/sales", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      customer: order.customer,
      paymentMethod: order.paymentMethod,
      items: order.items.map(({ id, price, quantity, totalAmount }) => ({
        productId: id.startsWith("custom-sale:") ? "custom-sale" : id,
        quantity,
        ...(id.startsWith("custom-sale:") ? { amount: totalAmount ?? price * quantity } : {}),
      })),
    }),
  });

  if (!response.ok) {
    const body = await response.json() as { error?: string };
    throw new Error(body.error ?? `Could not save order (HTTP ${response.status}).`);
  }

  return response.json() as Promise<SalesRecord>;
}
