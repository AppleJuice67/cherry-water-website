import { Router } from "express";
import { database } from "../database.js";

const router = Router();

// GET /api/dashboard — returns the recent sales, inventory, and today's expenses.
router.get("/dashboard", (_request, response) => {
  const { today } = database
    .prepare("SELECT date('now', 'localtime') AS today")
    .get();

  const salesRecords = database
    .prepare(`
      SELECT
        sales.id,
        date(sales.sold_at, 'localtime') AS date,
        time(sales.sold_at, 'localtime') AS local_time,
        sales.customer,
        COALESCE(SUM(sale_items.quantity), 0) AS refills,
        sales.payment_method AS paymentMethod,
        sales.total_amount AS amount,
        sales.status
      FROM sales
      LEFT JOIN sale_items ON sale_items.sale_id = sales.id
      WHERE date(sales.sold_at, 'localtime')
        BETWEEN date('now', 'localtime', '-6 days') AND date('now', 'localtime')
      GROUP BY sales.id
      ORDER BY sales.sold_at DESC
    `)
    .all()
    .map(({ local_time, ...sale }) => ({
      ...sale,
      time: new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(`${sale.date}T${local_time}`)),
    }));

  const inventoryItems = database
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

  const dailyExpenses = database
    .prepare(`
      SELECT
        expense_categories.name,
        SUM(expenses.amount) AS amount
      FROM expenses
      JOIN expense_categories ON expense_categories.id = expenses.category_id
      WHERE expenses.spent_on = date('now', 'localtime')
      GROUP BY expense_categories.id
      ORDER BY expense_categories.name
    `)
    .all();

  const expenseTotal = dailyExpenses.reduce((total, expense) => total + expense.amount, 0);

  response.json({ today, salesRecords, inventoryItems, dailyExpenses, expenseTotal });
});

export default router;
