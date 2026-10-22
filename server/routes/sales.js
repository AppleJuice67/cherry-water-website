import { randomUUID } from "node:crypto";
import { Router } from "express";
import { database } from "../database.js";

const router = Router();

class RequestValidationError extends Error {}

// GET /api/sales — returns saved sales for the Sales History page.
router.get("/sales", (_request, response) => {
  const sales = database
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

  response.json(sales);
});

// POST /api/sales — validates an order and saves its sale and items atomically.
router.post("/sales", (request, response, next) => {
  const body = request.body;

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    response.status(400).json({ error: "Request body must be a JSON object." });
    return;
  }

  const customer = typeof body.customer === "string" ? body.customer.trim() : "";
  const paymentMethod = body.paymentMethod;
  const requestedItems = body.items;

  if (customer.length > 120) {
    response.status(400).json({ error: "Customer name must be 120 characters or fewer." });
    return;
  }
  if (paymentMethod !== "Cash" && paymentMethod !== "GCash") {
    response.status(400).json({ error: "Payment method must be Cash or GCash." });
    return;
  }
  if (!Array.isArray(requestedItems) || requestedItems.length === 0) {
    response.status(400).json({ error: "An order must contain at least one item." });
    return;
  }

  const quantities = new Map();
  const customItems = [];
  for (const item of requestedItems) {
    if (
      !item
      || typeof item.productId !== "string"
      || !Number.isSafeInteger(item.quantity)
      || item.quantity <= 0
    ) {
      response.status(400).json({ error: "Each item needs a product ID and a positive whole-number quantity." });
      return;
    }

    if (item.productId === "custom-sale") {
      if (typeof item.amount !== "number" || !Number.isFinite(item.amount) || item.amount <= 0) {
        response.status(400).json({ error: "A custom sale needs an amount greater than zero." });
        return;
      }
      customItems.push({ amount: item.amount, quantity: item.quantity });
      continue;
    }

    const quantity = (quantities.get(item.productId) ?? 0) + item.quantity;
    if (!Number.isSafeInteger(quantity)) {
      response.status(400).json({ error: "Item quantity is too large." });
      return;
    }
    quantities.set(item.productId, quantity);
  }

  const saleId = `CW-${randomUUID()}`;

  try {
    const sale = database.transaction(() => {
      const findProduct = database.prepare(`
        SELECT id, name, price
        FROM products
        WHERE id = ? AND active = 1
      `);
      const insertSaleItem = database.prepare(`
        INSERT INTO sale_items (sale_id, product_id, product_name, unit_price, quantity)
        VALUES (@saleId, @productId, @productName, @unitPrice, @quantity)
      `);

      const saleItems = [...quantities].map(([productId, quantity]) => {
        const product = findProduct.get(productId);
        if (!product) throw new RequestValidationError(`Product "${productId}" is unavailable.`);

        return {
          productId: product.id,
          productName: product.name,
          unitPrice: product.price,
          quantity,
        };
      });
      if (customItems.length > 0) {
        const customProduct = findProduct.get("custom-sale");
        if (!customProduct) throw new RequestValidationError("Custom sales are unavailable.");
        saleItems.push(...customItems.map(({ amount, quantity }) => ({
          productId: customProduct.id,
          productName: customProduct.name,
          unitPrice: amount / quantity,
          quantity,
        })));
      }
      const standardTotal = saleItems.reduce(
        (total, item) => item.productId === "custom-sale"
          ? total
          : total + item.unitPrice * item.quantity,
        0,
      );
      const totalAmount = standardTotal + customItems.reduce((total, item) => total + item.amount, 0);
      if (!Number.isFinite(totalAmount)) {
        throw new RequestValidationError("Order total is too large.");
      }

      database.prepare(`
        INSERT INTO sales (id, customer, payment_method, total_amount)
        VALUES (?, ?, ?, ?)
      `).run(saleId, customer || "Walk-in customer", paymentMethod, totalAmount);

      saleItems.forEach((item) => insertSaleItem.run({ saleId, ...item }));

      return {
        id: saleId,
        customer: customer || "Walk-in customer",
        paymentMethod,
        amount: totalAmount,
        refills: saleItems.reduce((total, item) => total + item.quantity, 0),
      };
    })();

    const { date, localTime } = database
      .prepare(`
        SELECT
          date(sold_at, 'localtime') AS date,
          time(sold_at, 'localtime') AS localTime
        FROM sales
        WHERE id = ?
      `)
      .get(saleId);

    response.status(201).json({
      ...sale,
      date,
      time: new Intl.DateTimeFormat("en-US", {
        hour: "numeric",
        minute: "2-digit",
      }).format(new Date(`${date}T${localTime}`)),
      status: "Paid",
    });
  } catch (error) {
    if (error instanceof RequestValidationError) {
      response.status(400).json({ error: error.message });
      return;
    }
    next(error);
  }
});

export default router;
