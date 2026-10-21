import { Router } from "express";
import { database } from "../database.js";

const router = Router();

// GET /api/products — returns the products available to the frontend.
router.get("/products", (_request, response) => {
  const products = database
    .prepare(
      `SELECT id, name, description, price, active, created_at
       FROM products
       ORDER BY name`,
    )
    .all();

  response.json(products);
});

export default router;
