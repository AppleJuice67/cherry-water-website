import { randomUUID } from "node:crypto";
import { Router } from "express";
import { database } from "../database.js";

const router = Router();

router.get("/inventory", (_request, response) => {
  const categories = database
    .prepare("SELECT id, name FROM inventory_categories ORDER BY name")
    .all();
  const items = database
    .prepare(`
      SELECT
        id,
        name,
        category_id AS categoryId,
        unit,
        quantity,
        minimum_stock AS minimumStock
      FROM inventory_items
      ORDER BY name
    `)
    .all();

  response.json({ categories, items });
});

router.post("/inventory-categories", (request, response) => {
  const body = request.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    response.status(400).json({ error: "Request body must be a JSON object." });
    return;
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 120) {
    response.status(400).json({ error: "Category name must be between 1 and 120 characters." });
    return;
  }
  if (database.prepare("SELECT 1 FROM inventory_categories WHERE name = ? COLLATE NOCASE").get(name)) {
    response.status(409).json({ error: "That category already exists." });
    return;
  }

  const category = { id: `inventory-category-${randomUUID()}`, name };
  database
    .prepare("INSERT INTO inventory_categories (id, name) VALUES (@id, @name)")
    .run(category);

  response.status(201).json(category);
});

router.post("/inventory", (request, response) => {
  const body = request.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    response.status(400).json({ error: "Request body must be a JSON object." });
    return;
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const categoryId = body.categoryId;
  const unit = typeof body.unit === "string" ? body.unit.trim() : "";
  const quantity = body.quantity ?? null;
  const minimumStock = body.minimumStock ?? null;
  if (!name || name.length > 120 || !unit || unit.length > 40 || typeof categoryId !== "string") {
    response.status(400).json({ error: "Enter a valid item name, category, and unit." });
    return;
  }
  if (
    (quantity !== null && (typeof quantity !== "number" || !Number.isFinite(quantity) || quantity < 0))
    || (minimumStock !== null
      && (typeof minimumStock !== "number" || !Number.isFinite(minimumStock) || minimumStock < 0))
  ) {
    response.status(400).json({ error: "Stock quantities must be numbers of zero or greater." });
    return;
  }
  if (!database.prepare("SELECT 1 FROM inventory_categories WHERE id = ?").get(categoryId)) {
    response.status(400).json({ error: "Selected inventory category is unavailable." });
    return;
  }

  const item = {
    id: `inventory-${randomUUID()}`,
    name,
    categoryId,
    unit,
    quantity,
    minimumStock,
  };
  database.prepare(`
    INSERT INTO inventory_items (id, name, category_id, unit, quantity, minimum_stock)
    VALUES (@id, @name, @categoryId, @unit, @quantity, @minimumStock)
  `).run(item);

  response.status(201).json(item);
});

router.patch("/inventory/:itemId/quantity", (request, response) => {
  const { quantity } = request.body ?? {};
  if (typeof quantity !== "number" || !Number.isFinite(quantity) || quantity < 0) {
    response.status(400).json({ error: "Stock quantity must be a number of zero or greater." });
    return;
  }

  const result = database
    .prepare("UPDATE inventory_items SET quantity = ? WHERE id = ?")
    .run(quantity, request.params.itemId);

  if (result.changes === 0) {
    response.status(404).json({ error: "Inventory item was not found." });
    return;
  }

  const item = database
    .prepare(`
      SELECT
        id,
        name,
        category_id AS categoryId,
        unit,
        quantity,
        minimum_stock AS minimumStock
      FROM inventory_items
      WHERE id = ?
    `)
    .get(request.params.itemId);

  response.json(item);
});

export default router;
