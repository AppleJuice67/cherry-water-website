import { randomUUID } from "node:crypto";
import { Router } from "express";
import { database } from "../database.js";

const router = Router();

router.get("/expenses", (_request, response) => {
  const categories = database
    .prepare("SELECT id, name FROM expense_categories ORDER BY name")
    .all();
  const records = database
    .prepare(`
      SELECT
        id,
        category_id AS categoryId,
        spent_on AS date,
        amount,
        note
      FROM expenses
      ORDER BY spent_on DESC, created_at DESC
    `)
    .all();

  response.json({ categories, records });
});

router.post("/expenses", (request, response) => {
  const body = request.body;
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    response.status(400).json({ error: "Request body must be a JSON object." });
    return;
  }

  const { categoryId, date, amount } = body;
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (typeof categoryId !== "string" || !categoryId) {
    response.status(400).json({ error: "Choose an expense category." });
    return;
  }
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    response.status(400).json({ error: "Enter a valid expense date." });
    return;
  }
  const parsedDate = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
    response.status(400).json({ error: "Enter a valid expense date." });
    return;
  }
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    response.status(400).json({ error: "Expense amount must be greater than zero." });
    return;
  }
  if (note.length > 500) {
    response.status(400).json({ error: "Expense note must be 500 characters or fewer." });
    return;
  }
  if (!database.prepare("SELECT 1 FROM expense_categories WHERE id = ?").get(categoryId)) {
    response.status(400).json({ error: "Selected expense category is unavailable." });
    return;
  }

  const record = {
    id: `EXP-${randomUUID()}`,
    categoryId,
    date,
    amount,
    note,
  };
  database
    .prepare(`
      INSERT INTO expenses (id, category_id, spent_on, amount, note)
      VALUES (@id, @categoryId, @date, @amount, @note)
    `)
    .run(record);

  response.status(201).json(record);
});

router.post("/expense-categories", (request, response, next) => {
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
  if (database.prepare("SELECT 1 FROM expense_categories WHERE name = ? COLLATE NOCASE").get(name)) {
    response.status(409).json({ error: "That category already exists." });
    return;
  }

  const category = { id: `expense-category-${randomUUID()}`, name };
  try {
    database
      .prepare("INSERT INTO expense_categories (id, name) VALUES (@id, @name)")
      .run(category);
  } catch (error) {
    next(error);
    return;
  }
  response.status(201).json(category);
});

export default router;
