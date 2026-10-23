import express from "express";
import dashboardRoutes from "./routes/dashboard.js";
import expenseRoutes from "./routes/expenses.js";
import healthRoutes from "./routes/health.js";
import inventoryRoutes from "./routes/inventory.js";
import productRoutes from "./routes/products.js";
import salesRoutes from "./routes/sales.js";

const app = express();
const port = Number(process.env.API_PORT ?? 3000);

app.use(express.json());

// Mount API route groups under the shared /api prefix.
app.use("/api", healthRoutes);
app.use("/api", dashboardRoutes);
app.use("/api", inventoryRoutes);
app.use("/api", expenseRoutes);
app.use("/api", productRoutes);
app.use("/api", salesRoutes);

app.listen(port, () => {
  console.log(`API server listening on http://localhost:${port}`);
});
