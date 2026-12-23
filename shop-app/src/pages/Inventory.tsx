import { useMemo, useState, type FormEvent } from "react"

import {
  Alert,
  Button,
  Chip,
  MenuItem,
  TextField,
} from "@mui/material"

import AddOutlined from "@mui/icons-material/AddOutlined"

import CategoryOutlined from "@mui/icons-material/CategoryOutlined"

import DeleteOutlined from "@mui/icons-material/DeleteOutlined"

import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined"

import { useConfirm } from "../components/ConfirmProvider"

import { Badge, FormDialog, MetricCard, PageHeading, Panel } from "../components/ui"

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

// Turn a stock count into the label and colour shown on each item card.

function StockBadge({ item }: { item: InventoryItem }) {
  if (item.quantity === null) return <Badge tone="neutral">Stock not set</Badge>

  if (item.quantity === 0) return <Badge tone="void">Out of stock</Badge>

  return <Badge tone="paid">In stock</Badge>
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
            ? "Containers you sell are taken from this item. If you delete it, choose another one in Settings. Past sales are not affected."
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
      <PageHeading
        title="Inventory"
        note="Track your stock and organize items by category."
      >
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
      </PageHeading>

      <section className="metric-grid three">
        <MetricCard
          label="Inventory items"
          icon={Inventory2Outlined}
          value={items.length}
          note={`Across ${categories.length} categories`}
        />
        <MetricCard
          label="Stock levels set"
          value={`${stockSetCount} / ${items.length}`}
          note="Enter counts to track stock"
        />
        <MetricCard
          label="Categories"
          value={categories.length}
          note="Organize items by type"
        />
      </section>

      <section className="stock-grid" aria-label="Inventory items">
        {items.map((item) => {
          return (
            <article className="stock-card" key={item.id}>
              <div className="stock-top">
                <div>
                  <h2 className="f-semibold">{item.name}</h2>
                  <span>
                    {categoryNames.get(item.categoryId) ?? "Uncategorized"}
                    {item.id === containerItemId && " · goes down when you sell a container"}
                  </span>
                </div>
                <StockBadge item={item} />
              </div>
              <div className="stock-count">
                <strong>{item.quantity === null ? "—" : item.quantity}</strong>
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
            </article>
          )
        })}
        {items.length === 0 && (
          <p className="empty-state">
            No inventory items yet. Add an item to get started.
          </p>
        )}
      </section>

      <Panel title="Categories">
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
              />
            )
          })}
        </div>
        {deleteError && (
          <Alert severity="error" onClose={() => setDeleteError("")}>
            {deleteError}
          </Alert>
        )}
      </Panel>

      <FormDialog
        open={itemDialogOpen}
        title="Add inventory item"
        submitLabel="Add item"
        error={formError}
        onSubmit={submitItem}
        onClose={() => setItemDialogOpen(false)}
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
      </FormDialog>

      <FormDialog
        open={categoryDialogOpen}
        title="Add item category"
        submitLabel="Add category"
        error={formError}
        onSubmit={submitCategory}
        onClose={() => setCategoryDialogOpen(false)}
      >
            <TextField
              autoFocus
              fullWidth
              required
              label="Category name"
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              helperText={`Existing categories: ${categories.map((category) => category.name).join(", ") || "none"}`}
            />
      </FormDialog>

      <FormDialog
        open={quantityDialogItem !== null}
        title={quantityDialogItem?.quantity === null ? "Set stock level" : "Adjust stock"}
        submitLabel="Save stock"
        error={formError}
        onSubmit={saveQuantity}
        onClose={() => setQuantityDialogItem(null)}
      >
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
      </FormDialog>
    </main>
  )
}
