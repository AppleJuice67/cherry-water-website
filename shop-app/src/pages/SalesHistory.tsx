import { useMemo, useState } from "react"

import {
  Alert,
  Button,
  Box,
  InputAdornment,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
} from "@mui/material"

import SearchOutlined from "@mui/icons-material/SearchOutlined"

import { useConfirm } from "../components/ConfirmProvider"

import { MetricCard, PageHeading, Panel, StatusBadge } from "../components/ui"

import type { SalesRecord } from "../types"

type DateFilter = "all" | "today" | "week"

const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
})

// Format date-only values consistently without local time-zone offsets.

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",

    day: "numeric",

    year: "numeric",

    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`))
}

// Search and filter saved sales, then summarize the matching paid transactions.

export default function SalesHistory({
  records,

  today,

  onVoidSale,

  onDeleteSale,

  onMarkPaid,
}: {
  records: SalesRecord[]

  today: string

  onVoidSale: (saleId: string) => Promise<void>

  onDeleteSale: (saleId: string) => Promise<void>

  onMarkPaid: (saleId: string) => Promise<void>
}) {
  const confirm = useConfirm()

  const [search, setSearch] = useState("")

  const [actionError, setActionError] = useState("")

  // Mark an unpaid sale as paid once the customer has paid.
  async function markRecordPaid(record: SalesRecord) {
    if (
      !(await confirm({
        title: "Mark as paid?",
        message: "Use this when the customer has paid for this order.",
        details: [
          { label: "Customer", value: record.customer },
          { label: "Amount", value: currency.format(record.amount) },
        ],
        confirmLabel: "Mark as paid",
        tone: "success",
      }))
    )
      return

    setActionError("")

    try {
      await onMarkPaid(record.id)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Could not mark this sale paid.",
      )
    }
  }

  // Ask first, then void a paid or unpaid sale so it stops counting in totals.
  async function voidRecord(record: SalesRecord) {
    const unpaid = record.status === "Unpaid"

    if (
      !(await confirm({
        title: unpaid ? "Void this unpaid order?" : "Void this sale?",
        message: unpaid
          ? "The customer will no longer owe this amount, and any containers it took from stock will be put back."
          : "It will stop counting in your totals, and any containers it took from stock will be put back.",
        details: [
          { label: "Customer", value: record.customer },
          { label: "Amount", value: currency.format(record.amount) },
        ],
        confirmLabel: unpaid ? "Void order" : "Void sale",
        cancelLabel: "Keep it",
        tone: "danger",
      }))
    )
      return

    setActionError("")

    try {
      await onVoidSale(record.id)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Could not void this sale.",
      )
    }
  }

  // Ask first, then permanently delete a voided sale.
  async function deleteRecord(record: SalesRecord) {
    if (
      !(await confirm({
        title: "Delete this sale permanently?",
        message: "This cannot be undone.",
        details: [
          { label: "Customer", value: record.customer },
          { label: "Amount", value: currency.format(record.amount) },
        ],
        confirmLabel: "Delete",
        tone: "danger",
      }))
    )
      return

    setActionError("")

    try {
      await onDeleteSale(record.id)
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Could not delete this sale.",
      )
    }
  }

  const [dateFilter, setDateFilter] = useState<DateFilter>("all")

  // Apply the search text and selected date period to the saved transactions.

  const filteredRecords = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()

    const weekStart = new Date(`${today}T00:00:00Z`)

    weekStart.setUTCDate(weekStart.getUTCDate() - 6)

    const firstDayOfWeek = weekStart.toISOString().slice(0, 10)

    return records.filter((record) => {
      const matchesSearch =
        !normalizedSearch ||
        record.id.toLowerCase().includes(normalizedSearch) ||
        record.customer.toLowerCase().includes(normalizedSearch)

      const matchesDate =
        dateFilter === "all" ||
        (dateFilter === "today" && record.date === today) ||
        (dateFilter === "week" &&
          record.date >= firstDayOfWeek &&
          record.date <= today)

      return matchesSearch && matchesDate
    })
  }, [records, search, dateFilter, today])

  const paidRecords = filteredRecords.filter(
    (record) => record.status === "Paid",
  )

  const totalSales = paidRecords.reduce(
    (total, record) => total + record.amount,
    0,
  )

  const totalRefills = paidRecords.reduce(
    (total, record) => total + record.refills,
    0,
  )

  const averageSale = paidRecords.length ? totalSales / paidRecords.length : 0

  return (
    <main className="page-content">
      <PageHeading
        title="Sales History"
        note="Review and search recorded customer transactions."
      />

      <section className="metric-grid three">
        <MetricCard
          label="Paid sales"
          value={currency.format(totalSales)}
          note="For the selected date range"
        />
        <MetricCard
          label="Paid transactions"
          value={paidRecords.length}
          note={`${totalRefills} refills sold`}
        />
        <MetricCard
          label="Average sale"
          value={currency.format(averageSale)}
          note="Per paid transaction"
        />
      </section>

      <Panel
        title="Transactions"
        note={`${filteredRecords.length} ${filteredRecords.length === 1 ? "record" : "records"}`}
        flush
        actions={
          <Box
            sx={{
              display: "flex",

              flexDirection: { xs: "column", sm: "row" },

              gap: 1.5,

              width: { xs: "100%", sm: "auto" },
            }}
          >
            <TextField
              size="small"
              placeholder="Search sales..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              sx={{ width: { xs: "100%", sm: 240 } }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchOutlined fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                },
              }}
            />
            <Select<DateFilter>
              size="small"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
              aria-label="Filter sales by date"
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="all">All dates</MenuItem>
              <MenuItem value="today">Today</MenuItem>
              <MenuItem value="week">Last 7 days</MenuItem>
            </Select>
          </Box>
        }
      >

        {actionError && (
          <Alert
            severity="error"
            onClose={() => setActionError("")}
            sx={{ mx: 3, mb: 2 }}
          >
            {actionError}
          </Alert>
        )}
        <TableContainer sx={{ maxHeight: 560 }}>
          <Table stickyHeader aria-label="Sales history">
            <TableHead>
              <TableRow>
                {["Date", "Customer", "Refills", "Amount", "Status", "Action"].map(
                  (heading) => (
                    <TableCell
                      key={heading}
                      align={heading === "Amount" ? "right" : "left"}
                    >
                      {heading}
                    </TableCell>
                  ),
                )}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredRecords.map((record) => (
                <TableRow
                  key={record.id}
                  hover
                  sx={record.status === "Voided" ? { opacity: 0.55 } : undefined}
                >
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    {formatDate(record.date)}
                    <small className="cell-note">{record.time}</small>
                  </TableCell>
                  <TableCell>{record.customer}</TableCell>
                  <TableCell>{record.refills}</TableCell>
                  <TableCell align="right" className="amount-cell">
                    <span
                      style={{
                        textDecoration:
                          record.status === "Voided" ? "line-through" : "none",
                      }}
                    >
                      {currency.format(record.amount)}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={record.status} />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      {record.status === "Unpaid" && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="success"
                          sx={{ whiteSpace: "nowrap" }}
                          onClick={() => void markRecordPaid(record)}
                        >
                          Mark as paid
                        </Button>
                      )}
                      {(record.status === "Paid" || record.status === "Unpaid") && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          onClick={() => void voidRecord(record)}
                        >
                          Void
                        </Button>
                      )}
                      {record.status === "Voided" && (
                        <Button
                          size="small"
                          variant="outlined"
                          color="error"
                          onClick={() => void deleteRecord(record)}
                        >
                          Delete
                        </Button>
                      )}
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
              {filteredRecords.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    align="center"
                    sx={{ py: 6, color: "text.secondary" }}
                  >
                    No sales match your search and date filter.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Panel>
    </main>
  )
}
