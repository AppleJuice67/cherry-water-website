import { Router } from "express";
import { database } from "../database.js";

const router = Router();

// GET /api/dashboard — returns sales and expenses for a preset range or selected calendar day.
router.get("/dashboard", (request, response) => {
  const range = request.query.range ?? "today";
  if (typeof range !== "string" || (range !== "today" && range !== "7days" && range !== "all" && range !== "date")) {
    response.status(400).json({ error: "Range must be today, 7days, all, or date." });
    return;
  }
  const selectedDate = request.query.date;
  if (range === "date" && (
    typeof selectedDate !== "string"
    || !/^\d{4}-\d{2}-\d{2}$/.test(selectedDate)
    || Number.isNaN(new Date(`${selectedDate}T00:00:00Z`).getTime())
    || new Date(`${selectedDate}T00:00:00Z`).toISOString().slice(0, 10) !== selectedDate
  )) {
    response.status(400).json({ error: "A valid date in YYYY-MM-DD format is required." });
    return;
  }

  const { today } = database
    .prepare("SELECT date('now', 'localtime') AS today")
    .get();

  // Keep range predicates server-defined so query input cannot alter the SQL.
  const salesDateFilter = range === "today"
    ? "date(sales.sold_at, 'localtime') = date('now', 'localtime')"
    : range === "7days"
    ? "date(sales.sold_at, 'localtime') BETWEEN date('now', 'localtime', '-6 days') AND date('now', 'localtime')"
    : range === "date"
    ? "date(sales.sold_at, 'localtime') = ?"
    : "1 = 1";
  const salesQuery = database.prepare(`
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
      WHERE ${salesDateFilter}
      GROUP BY sales.id
      ORDER BY sales.sold_at DESC
    `);
  const salesRows = range === "date" ? salesQuery.all(selectedDate) : salesQuery.all();
  const salesRecords = salesRows.map(({ local_time, ...sale }) => ({
      ...sale,
      time: new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(`${sale.date}T${local_time}`)),
    }));

  const expenseDateFilter = range === "today"
    ? "expenses.spent_on = date('now', 'localtime')"
    : range === "7days"
    ? "expenses.spent_on BETWEEN date('now', 'localtime', '-6 days') AND date('now', 'localtime')"
    : range === "date"
    ? "expenses.spent_on = ?"
    : "1 = 1";
  const expenseQuery = database.prepare(`
      SELECT
        expense_categories.name,
        SUM(expenses.amount) AS amount
      FROM expenses
      JOIN expense_categories ON expense_categories.id = expenses.category_id
      WHERE ${expenseDateFilter}
      GROUP BY expense_categories.id
      ORDER BY expense_categories.name
    `);
  const expenses = range === "date" ? expenseQuery.all(selectedDate) : expenseQuery.all();

  const expenseTotal = expenses.reduce((total, expense) => total + expense.amount, 0);

  response.json({ today, salesRecords, expenses, expenseTotal });
});

export default router;
