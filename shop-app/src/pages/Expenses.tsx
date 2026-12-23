import { useMemo, useState, type FormEvent } from "react"

import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  MenuItem,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material"

import AddOutlined from "@mui/icons-material/AddOutlined"

import CategoryOutlined from "@mui/icons-material/CategoryOutlined"

import DeleteOutlined from "@mui/icons-material/DeleteOutlined"

import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined"

import { useConfirm } from "../components/ConfirmProvider"

import { FormDialog, MetricCard, PageHeading, Panel } from "../components/ui"

import type { AppSettings, ExpenseCategory, ExpenseRecord } from "../types"

type ExpenseForm = {
  categoryId: string

  date: string

  amount: string

  note: string
}

const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
})

// The two bills in the monthly comparison. Settings says which category each one is.

const utilities = [
  { setting: "waterBillCategoryId", label: "Water bill", color: "#38bdf8" },

  { setting: "electricityBillCategoryId", label: "Electricity bill", color: "#f59e0b" },
] as const

// Return a local YYYY-MM-DD date for date inputs and same-day comparisons.

function getTodayDate() {
  const today = new Date()

  return [
    today.getFullYear(),

    String(today.getMonth() + 1).padStart(2, "0"),

    String(today.getDate()).padStart(2, "0"),
  ].join("-")
}

// Start new expense entries with today's date and no preselected amount.

function createEmptyExpenseForm(): ExpenseForm {
  return { categoryId: "", date: getTodayDate(), amount: "", note: "" }
}

// Build month labels for the six-month utility comparison.

function getRecentMonths(referenceDate: string) {
  const reference = new Date(`${referenceDate}T00:00:00Z`)

  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(
      Date.UTC(
        reference.getUTCFullYear(),
        reference.getUTCMonth() - (5 - index),
        1,
      ),
    )

    return {
      key: `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`,

      label: new Intl.DateTimeFormat("en", {
        month: "short",
        timeZone: "UTC",
      }).format(date),
    }
  })
}

// Format date-only strings without shifting them across time zones.

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",

    day: "numeric",

    year: "numeric",

    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`))
}

// Show expense totals, utility trends, records, and entry dialogs.

export default function Expenses({
  categories,

  records,

  settings,

  onOpenSettings,

  onAddCategory,

  onAddExpense,

  onDeleteCategory,

  onDeleteExpense,

  isLoading = false,
}: {
  categories: ExpenseCategory[]

  records: ExpenseRecord[]

  settings: AppSettings | null

  onOpenSettings: () => void

  onAddCategory: (name: string) => Promise<void>

  onAddExpense: (expense: Omit<ExpenseRecord, "id">) => Promise<void>

  onDeleteCategory: (categoryId: string) => Promise<void>

  onDeleteExpense: (expenseId: string) => Promise<void>

  isLoading?: boolean
}) {
  const confirm = useConfirm()

  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false)

  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)

  const [form, setForm] = useState<ExpenseForm>(createEmptyExpenseForm)

  const [categoryName, setCategoryName] = useState("")

  const [error, setError] = useState("")

  const [deleteError, setDeleteError] = useState("")

  // Ask first, then delete a category; categories with records are refused.
  async function deleteCategory(category: ExpenseCategory) {
    const inComparison = utilities.some(({ setting }) => settings?.[setting] === category.id)

    if (
      !(await confirm({
        title: "Delete this category?",
        message: `${
          inComparison
            ? "The monthly bill comparison uses this category. If you delete it, choose another one in Settings. "
            : ""
        }Only categories with no expense records can be deleted.`,
        details: [{ label: "Category", value: category.name }],
        confirmLabel: "Delete category",
        tone: "danger",
      }))
    )
      return

    setDeleteError("")

    try {
      await onDeleteCategory(category.id)
    } catch (caught) {
      setDeleteError(
        caught instanceof Error
          ? caught.message
          : "Could not delete this category.",
      )
    }
  }

  // Ask first, then delete one expense record.
  async function deleteExpense(record: ExpenseRecord) {
    if (
      !(await confirm({
        title: "Delete this expense?",
        message:
          "This removes it from your expense totals. It cannot be undone.",
        details: [
          {
            label: "Category",
            value: categoryNames.get(record.categoryId) ?? "Other",
          },
          { label: "Date", value: record.date },
          { label: "Amount", value: currency.format(record.amount) },
        ],
        confirmLabel: "Delete expense",
        tone: "danger",
      }))
    )
      return

    setDeleteError("")

    try {
      await onDeleteExpense(record.id)
    } catch (caught) {
      setDeleteError(
        caught instanceof Error
          ? caught.message
          : "Could not delete this expense.",
      )
    }
  }

  const categoryNames = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),

    [categories],
  )

  const today = getTodayDate()

  const todayRecords = records.filter((record) => record.date === today)

  const todayTotal = todayRecords.reduce(
    (total, record) => total + record.amount,
    0,
  )

  const totalExpenses = records.reduce(
    (total, record) => total + record.amount,
    0,
  )

  const recentMonths = getRecentMonths(today)

  const utilityCategories = utilities.flatMap(({ setting, label, color }) => {
    const id = settings?.[setting]

    return id && categoryNames.has(id) ? [{ id, label, color }] : []
  })

  // Bills whose category was deleted or never chosen.
  const missingUtilities = utilities.filter(
    ({ setting, label }) =>
      settings &&
      settings[setting] !== null &&
      !utilityCategories.some((category) => category.label === label),
  )

  const monthlyUtilityTotals = recentMonths.map((month) => ({
    ...month,

    totals: utilityCategories.map((category) => ({
      ...category,

      amount: records

        .filter(
          (record) =>
            record.categoryId === category.id &&
            record.date.slice(0, 7) === month.key,
        )

        .reduce((total, record) => total + record.amount, 0),
    })),
  }))

  const maxUtilityTotal = Math.max(
    0,
    ...monthlyUtilityTotals.flatMap((month) =>
      month.totals.map((category) => category.amount),
    ),
  )

  const hasUtilityRecords = maxUtilityTotal > 0

  // Prepare a clean expense form, defaulting its category when possible.

  function openExpenseDialog() {
    setForm({
      ...createEmptyExpenseForm(),
      categoryId: categories[0]?.id ?? "",
    })

    setError("")

    setExpenseDialogOpen(true)
  }

  // Validate and save an expense before closing its form.

  async function submitExpense(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const amount = Number(form.amount)

    if (
      !form.categoryId ||
      !form.date ||
      form.amount === "" ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setError("Choose a category, date, and amount greater than zero.")

      return
    }

    try {
      await onAddExpense({
        categoryId: form.categoryId,

        date: form.date,

        amount,

        note: form.note.trim(),
      })

      setForm(createEmptyExpenseForm())

      setError("")

      setExpenseDialogOpen(false)
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not save expense.",
      )
    }
  }

  // Save a new category so it can be selected for future expenses.

  async function submitCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const name = categoryName.trim()

    if (!name) {
      setError("Enter a category name.")

      return
    }

    if (
      categories.some(
        (category) => category.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      setError("That category already exists.")

      return
    }

    try {
      await onAddCategory(name)

      setCategoryName("")

      setError("")

      setCategoryDialogOpen(false)
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not save category.",
      )
    }
  }

  return (
    <main className="page-content">
      <PageHeading
        title="Expenses"
        note="Record daily purchases and keep expense categories organized."
      >
          <Button
            variant="outlined"
            startIcon={<CategoryOutlined />}
            onClick={() => {
              setCategoryName("")
              setError("")
              setCategoryDialogOpen(true)
            }}
          >
            Add category
          </Button>
          <Button
            variant="contained"
            startIcon={<AddOutlined />}
            onClick={openExpenseDialog}
          >
            Add expense
          </Button>
      </PageHeading>

      <section className="metric-grid three">
        <MetricCard
          label="Today's expenses"
          icon={PaymentsOutlined}
          value={currency.format(todayTotal)}
          note={`Across ${todayRecords.length} expense records`}
        />
        <MetricCard
          label="All recorded expenses"
          value={currency.format(totalExpenses)}
          note={`${records.length} total records`}
        />
        <MetricCard
          label="Expense categories"
          value={categories.length}
          note="Add a category for other purchases"
        />
      </section>

      <Panel
        title="Monthly utility bill comparison"
        note="Compare recorded water and electricity bills over the last six months."
        actions={
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 2 }}>
            {utilityCategories.map((category) => (
              <Box
                key={category.label}
                sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
              >
                <Box
                  aria-hidden="true"
                  sx={{
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    bgcolor: category.color,
                  }}
                />
                <Typography sx={{ color: "text.secondary", fontSize: 13 }}>
                  {category.label}
                </Typography>
              </Box>
            ))}
          </Box>
        }
      >
        {missingUtilities.length > 0 && (
          <Alert
            severity="warning"
            action={
              <Button variant="text" size="small" onClick={onOpenSettings}>
                Open Settings
              </Button>
            }
          >
            {missingUtilities.map(({ label }) => label).join(" and ")}: the category used
            before was deleted. Choose another one to compare it here.
          </Alert>
        )}
        {hasUtilityRecords ? (
          <Box sx={{ overflowX: "auto" }}>
            <Box
              role="img"
              aria-label="Monthly comparison of water and electricity bill expenses"
              sx={{
                display: "grid",

                gridTemplateColumns: "repeat(6, minmax(84px, 1fr))",

                gap: { xs: 1, sm: 2 },

                minWidth: 560,
              }}
            >
              {monthlyUtilityTotals.map((month) => (
                <Box
                  key={month.key}
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",

                      width: "100%",

                      height: 164,

                      alignItems: "flex-end",

                      justifyContent: "center",

                      gap: 1,

                      borderBottom: "1px solid var(--line)",

                      backgroundImage:
                        "linear-gradient(to bottom, transparent calc(100% - 1px), var(--line) calc(100% - 1px))",
                    }}
                  >
                    {month.totals.map((category) => {
                      const height = maxUtilityTotal
                        ? (category.amount / maxUtilityTotal) * 136
                        : 0

                      return (
                        <Box
                          key={category.label}
                          title={`${category.label}: ${currency.format(category.amount)}`}
                          aria-label={`${month.label} ${category.label}: ${currency.format(category.amount)}`}
                          sx={{
                            width: { xs: 20, sm: 28 },

                            height: height ? `${Math.max(height, 3)}px` : "0px",

                            minHeight: height ? 3 : 0,

                            borderRadius: "4px 4px 0 0",

                            bgcolor: category.color,

                            transition: "height 180ms ease",
                          }}
                        />
                      )
                    })}
                  </Box>
                  <Typography
                    sx={{
                      color: "text.primary",
                      fontSize: 12,
                      fontWeight: 600,
                    }}
                  >
                    {month.label}
                  </Typography>
                  <Box sx={{ width: "100%", textAlign: "center" }}>
                    {month.totals.map((category) => (
                      <Typography
                        key={category.label}
                        sx={{
                          color: "text.secondary",
                          fontSize: 10,
                          lineHeight: 1.6,
                        }}
                      >
                        {currency.format(category.amount)}
                      </Typography>
                    ))}
                  </Box>
                </Box>
              ))}
            </Box>
          </Box>
        ) : (
          <Typography
            sx={{
              py: 4,
              color: "text.secondary",
              fontSize: 13,
              textAlign: "center",
            }}
          >
            No water or electricity bills recorded yet. Add bills to see their
            monthly comparison.
          </Typography>
        )}
      </Panel>

      <Panel
        title="Expense records"
        note={
          isLoading
            ? "Loading expenses..."
            : `${records.length} ${records.length === 1 ? "record" : "records"}`
        }
        flush
      >
        <TableContainer sx={{ maxHeight: 560 }}>
          <Table stickyHeader aria-label="Expense records">
            <TableHead>
              <TableRow>
                {["Date", "Category", "Note", "Amount"].map((heading) => (
                  <TableCell
                    key={heading}
                    align={heading === "Amount" ? "right" : "left"}
                  >
                    {heading}
                  </TableCell>
                ))}
                <TableCell align="right" sx={{ width: 64 }}>
                  <span className="visually-hidden">Actions</span>
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {records.map((record) => (
                <TableRow key={record.id} hover>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{formatDate(record.date)}</TableCell>
                  <TableCell>{categoryNames.get(record.categoryId) ?? "Uncategorized"}</TableCell>
                  <TableCell sx={{ color: "text.secondary" }}>{record.note || "—"}</TableCell>
                  <TableCell align="right" className="amount-cell">
                    {currency.format(record.amount)}
                  </TableCell>
                  <TableCell align="right">
                    <IconButton
                      aria-label="Delete expense record"
                      color="error"
                      onClick={() => void deleteExpense(record)}
                    >
                      <DeleteOutlined />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && records.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    align="center"
                    sx={{ py: 6, color: "text.secondary" }}
                  >
                    No expenses recorded yet. Add an expense to get started.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
        {isLoading && (
          <Box role="status" sx={{ display: "grid", gap: 1, p: 2 }}>
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton key={index} variant="rounded" height={48} />
            ))}
          </Box>
        )}
      </Panel>

      <Panel title="Categories">
        <div className="expense-category-list">
          {categories.map((category) => (
            <Chip
              key={category.id}
              label={category.name}
              onDelete={() => void deleteCategory(category)}
              deleteIcon={
                <DeleteOutlined aria-label={`Delete ${category.name}`} />
              }
            />
          ))}
        </div>
        {deleteError && (
          <Alert
            severity="error"
            onClose={() => setDeleteError("")}
            sx={{ mt: 2 }}
          >
            {deleteError}
          </Alert>
        )}
      </Panel>

      <FormDialog
        open={expenseDialogOpen}
        title="Add expense"
        submitLabel="Save expense"
        error={error}
        onSubmit={submitExpense}
        onClose={() => setExpenseDialogOpen(false)}
      >
            <TextField
              select
              required
              label="Category"
              value={form.categoryId}
              onChange={(event) =>
                setForm({ ...form, categoryId: event.target.value })
              }
            >
              {categories.map((category) => (
                <MenuItem key={category.id} value={category.id}>
                  {category.name}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              required
              type="date"
              label="Date"
              value={form.date}
              onChange={(event) =>
                setForm({ ...form, date: event.target.value })
              }
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              required
              type="number"
              label="Amount"
              value={form.amount}
              onChange={(event) =>
                setForm({ ...form, amount: event.target.value })
              }
              slotProps={{ htmlInput: { min: 0.01, step: 0.01 } }}
              helperText="Enter the amount in Philippine pesos."
            />
            <TextField
              label="Note (optional)"
              value={form.note}
              onChange={(event) =>
                setForm({ ...form, note: event.target.value })
              }
              placeholder="e.g. 1 liter for cleaning"
            />
      </FormDialog>

      <FormDialog
        open={categoryDialogOpen}
        title="Add expense category"
        submitLabel="Add category"
        error={error}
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
    </main>
  )
}
