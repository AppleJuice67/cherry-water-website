// One-time helper: turn the old SQLite database (data/cherry-water.db) into a backup
// file that the new app can import (avatar menu > Backup & data > Import backup).
//
// Usage:  node scripts/export-legacy-db.mjs [path/to/cherry-water.db] [output.json]

import Database from "better-sqlite3"
import { writeFileSync } from "node:fs"

const databasePath = process.argv[2] ?? "data/cherry-water.db"

const outputPath = process.argv[3] ?? "cherry-water-backup.json"

const database = new Database(databasePath, { readonly: true, fileMustExist: true })

// SQLite stores UTC times as "YYYY-MM-DD HH:MM:SS"; convert to an ISO timestamp.

const toIso = (value) => new Date(`${value.replace(" ", "T")}Z`).toISOString()

const saleItems = database.prepare("SELECT * FROM sale_items ORDER BY id").all()

const sales = database
  .prepare("SELECT * FROM sales ORDER BY sold_at")
  .all()
  .map((sale) => ({
    id: sale.id,
    soldAt: toIso(sale.sold_at),
    customer: sale.customer,
    status: sale.status,
    totalAmount: sale.total_amount,
    items: saleItems
      .filter((item) => item.sale_id === sale.id)
      .map((item) => ({
        productId: item.product_id,
        productName: item.product_name,
        unitPrice: item.unit_price,
        quantity: item.quantity,
      })),
  }))

const data = {
  products: database
    .prepare("SELECT * FROM products")
    .all()
    .map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      price: row.price,
      active: row.active === 1,
    })),
  sales,
  inventoryCategories: database.prepare("SELECT id, name FROM inventory_categories").all(),
  inventoryItems: database
    .prepare("SELECT * FROM inventory_items")
    .all()
    .map((row) => ({
      id: row.id,
      name: row.name,
      categoryId: row.category_id,
      unit: row.unit,
      quantity: row.quantity,
      minimumStock: row.minimum_stock,
    })),
  expenseCategories: database.prepare("SELECT id, name FROM expense_categories").all(),
  expenses: database
    .prepare("SELECT * FROM expenses")
    .all()
    .map((row) => ({
      id: row.id,
      categoryId: row.category_id,
      date: row.spent_on,
      amount: row.amount,
      note: row.note,
      createdAt: toIso(row.created_at),
    })),
}

writeFileSync(
  outputPath,
  JSON.stringify({ app: "cherry-water", version: 1, exportedAt: new Date().toISOString(), data }, null, 2),
)

console.log(
  `Saved ${outputPath}: ${sales.length} sales, ${data.expenses.length} expenses, ${data.inventoryItems.length} inventory items.`,
)
