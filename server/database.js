import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dataDirectory = fileURLToPath(new URL("../data/", import.meta.url));
mkdirSync(dataDirectory, { recursive: true });

const databasePath = fileURLToPath(new URL("../data/cherry-water.db", import.meta.url));

export const database = new Database(databasePath);
database.pragma("journal_mode = WAL");
database.pragma("foreign_keys = ON");

database.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    price REAL NOT NULL CHECK (price >= 0),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sales (
    id TEXT PRIMARY KEY,
    sold_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    customer TEXT NOT NULL DEFAULT 'Walk-in customer',
    payment_method TEXT NOT NULL CHECK (payment_method IN ('Cash', 'GCash')),
    status TEXT NOT NULL DEFAULT 'Paid' CHECK (status IN ('Paid', 'Refunded')),
    total_amount REAL NOT NULL CHECK (total_amount >= 0)
  );

  CREATE TABLE IF NOT EXISTS sale_items (
    id INTEGER PRIMARY KEY,
    sale_id TEXT NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
    product_id TEXT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
    product_name TEXT NOT NULL,
    unit_price REAL NOT NULL CHECK (unit_price >= 0),
    quantity INTEGER NOT NULL CHECK (quantity > 0)
  );

  CREATE TABLE IF NOT EXISTS inventory_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS inventory_items (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category_id TEXT NOT NULL REFERENCES inventory_categories(id) ON DELETE RESTRICT,
    unit TEXT NOT NULL,
    quantity REAL CHECK (quantity IS NULL OR quantity >= 0),
    minimum_stock REAL CHECK (minimum_stock IS NULL OR minimum_stock >= 0)
  );

  CREATE TABLE IF NOT EXISTS expense_categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS expenses (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL REFERENCES expense_categories(id) ON DELETE RESTRICT,
    spent_on TEXT NOT NULL,
    amount REAL NOT NULL CHECK (amount >= 0),
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE INDEX IF NOT EXISTS sales_sold_at_idx ON sales(sold_at);
  CREATE INDEX IF NOT EXISTS expenses_spent_on_idx ON expenses(spent_on);
`);

const seedData = database.transaction(() => {
  const insertProduct = database.prepare(`
    INSERT INTO products (id, name, description, price)
    VALUES (@id, @name, @description, @price)
    ON CONFLICT(id) DO NOTHING
  `);
  const insertInventoryCategory = database.prepare(`
    INSERT INTO inventory_categories (id, name)
    VALUES (@id, @name)
    ON CONFLICT(id) DO NOTHING
  `);
  const insertInventoryItem = database.prepare(`
    INSERT INTO inventory_items (id, name, category_id, unit)
    VALUES (@id, @name, @categoryId, @unit)
    ON CONFLICT(id) DO NOTHING
  `);
  const insertExpenseCategory = database.prepare(`
    INSERT INTO expense_categories (id, name)
    VALUES (@id, @name)
    ON CONFLICT(id) DO NOTHING
  `);

  [
    { id: "pickup", name: "20L Gallon Pickup", description: "Refill · Customer pickup", price: 30 },
    { id: "delivery", name: "20L Gallon Delivery", description: "Refill · Delivery included", price: 35 },
    { id: "15l", name: "15L Container", description: "15-liter water refill", price: 15 },
    { id: "mineral", name: "Water Container with Mineral Water", description: "Container + mineral water", price: 220 },
    { id: "empty", name: "Empty Water Container", description: "Container only · No water", price: 200 },
    { id: "custom-sale", name: "Custom sale", description: "One-time custom charge", price: 0 },
  ].forEach((product) => insertProduct.run(product));

  [
    { id: "containers", name: "Containers" },
    { id: "cleaning-supplies", name: "Cleaning Supplies" },
  ].forEach((category) => insertInventoryCategory.run(category));

  [
    { id: "water-gallon-container", name: "Water Gallon Container", categoryId: "containers", unit: "pieces" },
    { id: "joy-dishwashing-liquid", name: "Joy Dishwashing Liquid", categoryId: "cleaning-supplies", unit: "pieces" },
  ].forEach((item) => insertInventoryItem.run(item));

  [
    { id: "joy-dishwashing-liquid", name: "Joy Dishwashing Liquid" },
    { id: "motorcycle-gas", name: "Motorcycle Gas" },
    { id: "water-bill", name: "Water Bill" },
    { id: "electricity-bill", name: "Electricity Bill" },
    { id: "rent", name: "Rent" },
  ].forEach((category) => insertExpenseCategory.run(category));
});

seedData();
