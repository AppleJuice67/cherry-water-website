import type { OrderItem, SalesRecord } from "../types"

import { deleteVoidedSale, listSales, saveSale, voidSale } from "../db/service"

type CreateSaleRequest = {
  customer: string
  items: OrderItem[]
}

// Load saved sales so history remains populated after a reload.

export async function getSalesHistory(
  _signal?: AbortSignal,
): Promise<SalesRecord[]> {
  return listSales()
}

// Check product prices and save the sale on this device.

export async function createSale(
  order: CreateSaleRequest,
): Promise<SalesRecord> {
  return saveSale(order)
}

// Void a sale so it no longer counts in totals.
export async function voidSaleRecord(saleId: string): Promise<SalesRecord> {
  return voidSale(saleId)
}

// Permanently delete a sale that was already voided.
export async function deleteSaleRecord(saleId: string): Promise<void> {
  return deleteVoidedSale(saleId)
}
