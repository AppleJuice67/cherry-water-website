import { useMemo, useState, type FormEvent, type ReactNode } from "react"

import {
  Alert,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  TextField,
  Typography,
} from "@mui/material"

import AddOutlined from "@mui/icons-material/AddOutlined"

import CategoryOutlined from "@mui/icons-material/CategoryOutlined"

import DeleteOutlined from "@mui/icons-material/DeleteOutlined"

import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined"

import { useConfirm } from "../components/ConfirmProvider"

import CountUp from "../components/CountUp"

import { useSettled } from "../motion/useMotion"

import type { InventoryCategory, InventoryItem } from "../types"

type ItemForm = {
  name: string

  categoryId: string

  unit: string

  quantity: string
}

const emptyItemForm: ItemForm = {
  name: "",

  categoryId: "",

  unit: "",

  quantity: "",
}

// Turn a stock count into the label and color shown on each item card.

function getStockStatus(item: InventoryItem) {
  if (item.quantity === null) return { label: "Stock not set", tone: "unset" }

  if (item.quantity === 0) return { label: "Out of stock", tone: "out" }

  return { label: "In stock", tone: "ok" }
}

// An item that is added while the page is open slides in. The rest are simply there.

function StockCard({ isNew, children }: { isNew: boolean; children: ReactNode }) {
  const [slideIn] = useState(isNew)

  return <article className={`stock-card ${slideIn ? "is-new" : ""}`}>{children}</article>
}

// Display saved stock and provide forms to add items, categories, and quantities.

export default function Inventory({
  items,

  categories,

  containerItemId,

  onAddItem,

  onAddCategory,

  onUpdateQuantity,

  onDeleteItem,

  onDeleteCategory,
}: {
  items: InventoryItem[]

  categories: InventoryCategory[]

  // The item that goes down when a container is sold.
  containerItemId: string | null

  onAddItem: (item: Omit<InventoryItem, "id">) => Promise<void>

  onAddCategory: (name: string) => Promise<void>

  onUpdateQuantity: (itemId: string, quantity: number) => Promise<void>

  onDeleteItem: (itemId: string) => Promise<void>

  onDeleteCategory: (categoryId: string) => Promise<void>
}) {
  const confirm = useConfirm()

  const settled = useSettled()

  const [itemDialogOpen, setItemDialogOpen] = useState(false)

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)

  const [quantityDialogItem, setQuantityDialogItem] =
    useState<InventoryItem | null>(null)

  const [itemForm, setItemForm] = useState<ItemForm>(emptyItemForm)

  const [categoryName, setCategoryName] = useState("")

  const [quantityInput, setQuantityInput] = useState("")

  const [formError, setFormError] = useState("")

  const [deleteError, setDeleteError] = useState("")

  // Ask first, then delete an item and show a message if it fails.
  async function deleteItem(item: InventoryItem) {
    if (
      !(await confirm({
        title: "Delete this item?",
        message:
          item.id === containerItemId
            ? "Containers you sell are taken from this item. If you delete it, choose another one in Prices & settings. Past sales are not affected."
            : "It will be removed from your inventory. Past sales are not affected.",
        details: [{ label: "Item", value: item.name }],
        confirmLabel: "Delete item",
        tone: "danger",
      }))
    )
      return

    setDeleteError("")

    try {
      await onDeleteItem(item.id)
    } catch (error) {
      setDeleteError(
        error instanceof Error ? error.message : "Could not delete this item.",
      )
    }
  }

  // Ask first, then delete a category; empty categories only.
  async function deleteCategory(category: InventoryCategory) {
    if (
      !(await confirm({
        title: "Delete this category?",
        message: "Only categories with no items can be deleted.",
        details: [{ label: "Category", value: category.name }],
        confirmLabel: "Delete category",
        tone: "danger",
      }))
    )
      return

    setDeleteError("")

    try {
      await onDeleteCategory(category.id)
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Could not delete this category.",
      )
    }
  }

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),

    [categories],
  )

  const stockSetCount = items.filter((item) => item.quantity !== null).length

  // Validate and save an inventory item before closing the form.

  async function submitItem(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const name = itemForm.name.trim()

    const unit = itemForm.unit.trim()

    const quantity = Number(itemForm.quantity)

    if (!name || !itemForm.categoryId || !unit) {
      setFormError("Enter an item name, category, and unit.")

      return
    }

    if (
      itemForm.quantity !== "" &&
      (!Number.isFinite(quantity) || quantity < 0)
    ) {
      setFormError("Stock quantities must be zero or greater.")

      return
    }

    try {
      await onAddItem({
        name,

        categoryId: itemForm.categoryId,

        unit,

        quantity: itemForm.quantity === "" ? null : quantity,

        minimumStock: null,
      })
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Could not add inventory item.",
      )

      return
    }

    setItemForm(emptyItemForm)

    setFormError("")

    setItemDialogOpen(false)
  }

  // Create a category after checking that its name is not already in use.

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const normalizedName = categoryName.trim()

    if (!normalizedName) {
      setFormError("Enter a category name.")

      return
    }

    if (
      categories.some(
        (category) =>
          category.name.toLowerCase() === normalizedName.toLowerCase(),
      )
    ) {
      setFormError("That category already exists.")

      return
    }

    try {
      await onAddCategory(normalizedName)
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Could not add inventory category.",
      )

      return
    }

    setCategoryName("")

    setFormError("")

    setCategoryDialogOpen(false)
  }

  // Persist a non-negative stock count and keep the dialog open if saving fails.

  async function saveQuantity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const quantity = Number(quantityInput)

    if (
      !quantityDialogItem ||
      quantityInput === "" ||
      !Number.isFinite(quantity) ||
      quantity < 0
    ) {
      setFormError("Enter a stock quantity of zero or greater.")

      return
    }

    try {
      await onUpdateQuantity(quantityDialogItem.id, quantity)
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Could not save stock quantity.",
      )

      return
    }

    setQuantityDialogItem(null)

    setQuantityInput("")

    setFormError("")
  }

  function openItemDialog() {
    setFormError("")

    setItemForm({ ...emptyItemForm, categoryId: categories[0]?.id ?? "" })

    setItemDialogOpen(true)
  }

  function openCategoryDialog() {
    setFormError("")

    setCategoryName("")

    setCategoryDialogOpen(true)
  }

  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="f-regular">Inventory</h1>
          <p className="f-regular">
            Track your stock and organize items by category.
          </p>
        </div>
        <div className="page-actions">
          <Button
            variant="outlined"
            startIcon={<CategoryOutlined />}
            onClick={openCategoryDialog}
          >
            Add category
          </Button>
          <Button
            variant="contained"
            startIcon={<AddOutlined />}
            onClick={openItemDialog}
          >
            Add item
          </Button>
        </div>
      </div>

      <section className="metric-grid inventory-summary">
        <article className="metric-card">
          <div>
            <span className="f-medium">Inventory items</span>
            <Inventory2Outlined sx={{ fontSize: 18 }} />
          </div>
          <strong className="f-semibold">{items.length}</strong>
          <small className="f-regular">
            Across {categories.length} categories
          </small>
        </article>
        <article className="metric-card">
          <div>
            <span className="f-medium">Stock levels set</span>
          </div>
          <strong className="f-semibold">
            {stockSetCount} / {items.length}
          </strong>
          <small className="f-regular">Enter counts to track stock</small>
        </article>
        <article className="metric-card">
          <div>
            <span className="f-medium">Categories</span>
          </div>
          <strong className="f-semibold">{categories.length}</strong>
          <small className="f-regular">Organize items by type</small>
        </article>
      </section>

      <section className="stock-grid" aria-label="Inventory items">
        {items.map((item) => {
          const status = getStockStatus(item)

          return (
            <StockCard isNew={settled} key={item.id}>
              <div className="stock-top">
                <div>
                  <h2 className="f-semibold">{item.name}</h2>
                  <span className="f-regular">
                    {categoryNames.get(item.categoryId) ?? "Uncategorized"}
                  </span>
                </div>
                <span className={`stock-pill ${status.tone}`}>
                  {status.label}
                </span>
              </div>
              <div className="stock-count">
                <strong>
                  {item.quantity === null ? (
                    "—"
                  ) : (
                    <CountUp
                      value={item.quantity}
                      duration={450}
                      format={(shown) =>
                        String(
                          Math.abs(shown - (item.quantity ?? 0)) < 0.5
                            ? item.quantity
                            : Math.round(shown),
                        )
                      }
                    />
                  )}
                </strong>
                <span>{item.unit}</span>
              </div>
              <div className="stock-actions">
                <Button
                  sx={{ flex: 1 }}
                  variant="outlined"
                  onClick={() => {
                    setFormError("")

                    setQuantityInput(
                      item.quantity === null ? "" : String(item.quantity),
                    )

                    setQuantityDialogItem(item)
                  }}
                >
                  {item.quantity === null ? "Set stock" : "Adjust"}
                </Button>
                <Button
                  variant="outlined"
                  color="error"
                  aria-label={`Delete ${item.name}`}
                  onClick={() => void deleteItem(item)}
                  sx={{ minWidth: 48, px: 0 }}
                >
                  <DeleteOutlined />
                </Button>
              </div>
            </StockCard>
          )
        })}
        {items.length === 0 && (
          <p className="empty-state">
            No inventory items yet. Add an item to get started.
          </p>
        )}
      </section>

      <section className="panel category-panel" aria-label="Categories">
        <div className="table-title">
          <h2 className="f-semibold">Categories</h2>
        </div>
        <div className="category-chips">
          {categories.map((category) => {
            const count = items.filter(
              (item) => item.categoryId === category.id,
            ).length

            return (
              <Chip
                key={category.id}
                label={`${category.name} · ${count} ${
                  count === 1 ? "item" : "items"
                }`}
                onDelete={() => void deleteCategory(category)}
                deleteIcon={
                  <DeleteOutlined aria-label={`Delete ${category.name}`} />
                }
                sx={{ height: 40, fontSize: 14 }}
              />
            )
          })}
        </div>
        {deleteError && (
          <Alert severity="error" onClose={() => setDeleteError("")}>
            {deleteError}
          </Alert>
        )}
      </section>

      <Dialog
        open={itemDialogOpen}
        onClose={() => setItemDialogOpen(false)}
        fullWidth
        maxWidth="xs"
      >
        <form onSubmit={submitItem}>
          <DialogTitle>Add inventory item</DialogTitle>
          <DialogContent
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              pt: "8px !important",
            }}
          >
            <TextField
              autoFocus
              required
              label="Item name"
              value={itemForm.name}
              onChange={(event) =>
                setItemForm({ ...itemForm, name: event.target.value })
              }
            />
            <TextField
              select
              required
              label="Category"
              value={itemForm.categoryId}
              onChange={(event) =>
                setItemForm({ ...itemForm, categoryId: event.target.value })
              }
              helperText="Need a new category? Close this form and choose Add category."
            >
              {categories.map((category) => (
                <MenuItem key={category.id} value={category.id}>
                  {category.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              required
              label="Unit (e.g. pieces, bottles)"
              value={itemForm.unit}
              onChange={(event) =>
                setItemForm({ ...itemForm, unit: event.target.value })
              }
            />
            <TextField
              label="Current stock (leave blank if unknown)"
              type="number"
              value={itemForm.quantity}
              onChange={(event) =>
                setItemForm({ ...itemForm, quantity: event.target.value })
              }
              slotProps={{ htmlInput: { min: 0 } }}
            />
            {formError && (
              <Typography color="error" role="alert" sx={{ fontSize: 13 }}>
                {formError}
              </Typography>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setItemDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Add item
            </Button>
          </DialogActions>
        </form>
      </Dialog>

      <Dialog
        open={categoryDialogOpen}
        onClose={() => setCategoryDialogOpen(false)}
        fullWidth
        maxWidth="xs"
      >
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
            {formError && (
              <Typography
                color="error"
                role="alert"
                sx={{ mt: 1, fontSize: 13 }}
              >
                {formError}
              </Typography>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setCategoryDialogOpen(false)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Add category
            </Button>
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
          <DialogTitle>
            {quantityDialogItem?.quantity === null
              ? "Set stock level"
              : "Adjust stock"}
          </DialogTitle>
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
            {formError && (
              <Typography
                color="error"
                role="alert"
                sx={{ mt: 1, fontSize: 13 }}
              >
                {formError}
              </Typography>
            )}
          </DialogContent>
          <DialogActions sx={{ p: 2 }}>
            <Button onClick={() => setQuantityDialogItem(null)}>Cancel</Button>
            <Button type="submit" variant="contained">
              Save stock
            </Button>
          </DialogActions>
        </form>
      </Dialog>
    </main>
  )
}
