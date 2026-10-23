import { useMemo, useState } from "react";
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import AddOutlined from "@mui/icons-material/AddOutlined";
import CategoryOutlined from "@mui/icons-material/CategoryOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import type { InventoryCategory, InventoryItem } from "../types";

type ItemForm = {
  name: string;
  categoryId: string;
  unit: string;
  quantity: string;
  minimumStock: string;
};

const emptyItemForm: ItemForm = {
  name: "",
  categoryId: "",
  unit: "",
  quantity: "",
  minimumStock: "",
};

function getStockStatus(item: InventoryItem) {
  if (item.quantity === null) return { label: "Stock not set", color: "default" as const };
  if (item.quantity === 0) return { label: "Out of stock", color: "error" as const };
  if (item.minimumStock !== null && item.quantity <= item.minimumStock) {
    return { label: "Low stock", color: "warning" as const };
  }
  return { label: "In stock", color: "success" as const };
}

export default function Inventory({
  items,
  categories,
  onAddItem,
  onAddCategory,
  onUpdateQuantity,
}: {
  items: InventoryItem[];
  categories: InventoryCategory[];
  onAddItem: (item: Omit<InventoryItem, "id">) => Promise<void>;
  onAddCategory: (name: string) => Promise<void>;
  onUpdateQuantity: (itemId: string, quantity: number) => Promise<void>;
}) {
  const [itemDialogOpen, setItemDialogOpen] = useState(false);
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [quantityDialogItem, setQuantityDialogItem] = useState<InventoryItem | null>(null);
  const [itemForm, setItemForm] = useState<ItemForm>(emptyItemForm);
  const [categoryName, setCategoryName] = useState("");
  const [quantityInput, setQuantityInput] = useState("");
  const [formError, setFormError] = useState("");

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  );
  const stockSetCount = items.filter((item) => item.quantity !== null).length;
  const lowStockCount = items.filter(
    (item) =>
      item.quantity === 0 ||
      (item.quantity !== null && item.minimumStock !== null && item.quantity <= item.minimumStock),
  ).length;

  async function submitItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = itemForm.name.trim();
    const unit = itemForm.unit.trim();
    const quantity = Number(itemForm.quantity);
    const minimumStock = itemForm.minimumStock === "" ? null : Number(itemForm.minimumStock);
    if (!name || !itemForm.categoryId || !unit) {
      setFormError("Enter an item name, category, and unit.");
      return;
    }
    if (
      (itemForm.quantity !== "" && (!Number.isFinite(quantity) || quantity < 0)) ||
      (minimumStock !== null && (!Number.isFinite(minimumStock) || minimumStock < 0))
    ) {
      setFormError("Stock quantities must be zero or greater.");
      return;
    }
    try {
      await onAddItem({
        name,
        categoryId: itemForm.categoryId,
        unit,
        quantity: itemForm.quantity === "" ? null : quantity,
        minimumStock,
      });
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not add inventory item.");
      return;
    }
    setItemForm(emptyItemForm);
    setFormError("");
    setItemDialogOpen(false);
  }

  async function submitCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalizedName = categoryName.trim();
    if (!normalizedName) {
      setFormError("Enter a category name.");
      return;
    }
    if (categories.some((category) => category.name.toLowerCase() === normalizedName.toLowerCase())) {
      setFormError("That category already exists.");
      return;
    }
    try {
      await onAddCategory(normalizedName);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not add inventory category.");
      return;
    }
    setCategoryName("");
    setFormError("");
    setCategoryDialogOpen(false);
  }

  async function saveQuantity(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const quantity = Number(quantityInput);
    if (!quantityDialogItem || quantityInput === "" || !Number.isFinite(quantity) || quantity < 0) {
      setFormError("Enter a stock quantity of zero or greater.");
      return;
    }
    try {
      await onUpdateQuantity(quantityDialogItem.id, quantity);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Could not save stock quantity.");
      return;
    }
    setQuantityDialogItem(null);
    setQuantityInput("");
    setFormError("");
  }

  function openItemDialog() {
    setFormError("");
    setItemForm({ ...emptyItemForm, categoryId: categories[0]?.id ?? "" });
    setItemDialogOpen(true);
  }

  function openCategoryDialog() {
    setFormError("");
    setCategoryName("");
    setCategoryDialogOpen(true);
  }

  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="f-regular">Inventory</h1>
          <p className="f-regular">Track your stock and organize items by category.</p>
        </div>
        <div className="page-actions">
          <Button variant="outlined" startIcon={<CategoryOutlined />} onClick={openCategoryDialog}>
            Add category
          </Button>
          <Button variant="contained" startIcon={<AddOutlined />} onClick={openItemDialog}>
            Add item
          </Button>
        </div>
      </div>

      <section className="metric-grid inventory-summary">
        <article className="metric-card">
          <div><span className="f-medium">Inventory items</span><Inventory2Outlined sx={{ fontSize: 18 }} /></div>
          <strong className="f-semibold">{items.length}</strong>
          <small className="f-regular">Across {categories.length} categories</small>
        </article>
        <article className="metric-card">
          <div><span className="f-medium">Stock levels set</span></div>
          <strong className="f-semibold">{stockSetCount} / {items.length}</strong>
          <small className="f-regular">Enter counts to track stock</small>
        </article>
        <article className="metric-card">
          <div><span className="f-medium">Needs attention</span></div>
          <strong className="f-semibold">{lowStockCount}</strong>
          <small className="f-regular">At or below minimum stock</small>
        </article>
      </section>

      <Paper variant="outlined" sx={{ overflow: "hidden", borderColor: "#e5eaf1", borderRadius: 3 }}>
        <div className="table-title">
          <div>
            <Typography component="h2" sx={{ color: "text.primary", fontSize: 16, fontWeight: 600 }}>
              Stock items
            </Typography>
            <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 12 }}>
              Inventory starts with stock levels unset until you enter your counts.
            </Typography>
          </div>
        </div>
        <TableContainer>
          <Table aria-label="Inventory items">
            <TableHead>
              <TableRow>
                {["Item", "Category", "In stock", "Minimum", "Status", "Action"].map((heading) => (
                  <TableCell
                    key={heading}
                    sx={{ backgroundColor: "#f8fafc", color: "text.secondary", fontSize: 12, fontWeight: 500 }}
                  >
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {items.map((item) => {
                const status = getStockStatus(item);
                return (
                  <TableRow key={item.id} hover>
                    <TableCell sx={{ color: "text.primary", fontSize: 13, fontWeight: 600 }}>{item.name}</TableCell>
                    <TableCell sx={{ color: "text.secondary", fontSize: 13 }}>
                      {categoryNames.get(item.categoryId) ?? "Uncategorized"}
                    </TableCell>
                    <TableCell sx={{ color: "text.primary", fontSize: 13 }}>
                      {item.quantity === null ? "Not set" : `${item.quantity} ${item.unit}`}
                    </TableCell>
                    <TableCell sx={{ color: "text.secondary", fontSize: 13 }}>
                      {item.minimumStock === null ? "Not set" : `${item.minimumStock} ${item.unit}`}
                    </TableCell>
                    <TableCell><Chip size="small" label={status.label} color={status.color} variant="outlined" /></TableCell>
                    <TableCell>
                      <Button
                        size="small"
                        variant="outlined"
                        onClick={() => {
                          setFormError("");
                          setQuantityInput(item.quantity === null ? "" : String(item.quantity));
                          setQuantityDialogItem(item);
                        }}
                      >
                        {item.quantity === null ? "Set stock" : "Adjust"}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
              {items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6, color: "text.secondary" }}>
                    No inventory items yet. Add an item to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>

      <Dialog open={itemDialogOpen} onClose={() => setItemDialogOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={submitItem}>
          <DialogTitle>Add inventory item</DialogTitle>
          <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "8px !important" }}>
            <TextField
              autoFocus
              required
              label="Item name"
              value={itemForm.name}
              onChange={(event) => setItemForm({ ...itemForm, name: event.target.value })}
            />
            <TextField
              select
              required
              label="Category"
              value={itemForm.categoryId}
              onChange={(event) => setItemForm({ ...itemForm, categoryId: event.target.value })}
              helperText="Need a new category? Close this form and choose Add category."
            >
              {categories.map((category) => (
                <MenuItem key={category.id} value={category.id}>{category.name}</MenuItem>
              ))}
            </TextField>
            <TextField
              required
              label="Unit (e.g. pieces, bottles)"
              value={itemForm.unit}
              onChange={(event) => setItemForm({ ...itemForm, unit: event.target.value })}
            />
            <TextField
              label="Current stock (leave blank if unknown)"
              type="number"
              value={itemForm.quantity}
              onChange={(event) => setItemForm({ ...itemForm, quantity: event.target.value })}
              slotProps={{ htmlInput: { min: 0 } }}
            />
            <TextField
              label="Minimum stock"
              type="number"
              value={itemForm.minimumStock}
              onChange={(event) => setItemForm({ ...itemForm, minimumStock: event.target.value })}
              slotProps={{ htmlInput: { min: 0 } }}
              helperText="Optional. Used to flag items that need restocking."
            />
            {formError && <Typography color="error" role="alert" sx={{ fontSize: 13 }}>{formError}</Typography>}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setItemDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Add item</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog open={categoryDialogOpen} onClose={() => setCategoryDialogOpen(false)} fullWidth maxWidth="xs">
        <form onSubmit={submitCategory}>
          <DialogTitle>Add item category</DialogTitle>
          <DialogContent sx={{ pt: "8px !important" }}>
            <TextField
              autoFocus
              fullWidth
              required
              label="Category name"
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              helperText={`Existing categories: ${categories.map((category) => category.name).join(", ") || "none"}`}
            />
            {formError && <Typography color="error" role="alert" sx={{ mt: 1, fontSize: 13 }}>{formError}</Typography>}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setCategoryDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">Add category</Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog
        open={quantityDialogItem !== null}
        onClose={() => setQuantityDialogItem(null)}
        fullWidth
        maxWidth="xs"
      >
        <form onSubmit={saveQuantity}>
          <DialogTitle>{quantityDialogItem?.quantity === null ? "Set stock level" : "Adjust stock"}</DialogTitle>
          <DialogContent sx={{ pt: "8px !important" }}>
            <TextField
              autoFocus
              fullWidth
              required
              type="number"
              label={`Quantity (${quantityDialogItem?.unit ?? "units"})`}
              value={quantityInput}
              onChange={(event) => setQuantityInput(event.target.value)}
              slotProps={{ htmlInput: { min: 0 } }}
            />
            {formError && <Typography color="error" role="alert" sx={{ mt: 1, fontSize: 13 }}>{formError}</Typography>}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setQuantityDialogItem(null)}>Cancel</Button>
            <Button type="submit" variant="contained">Save stock</Button>
          </DialogActions>
        </form>
      </Dialog>
    </main>
  );
}
