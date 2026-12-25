import { useMemo, useRef, useState } from "react"

import {
  Alert,
  Button,
  Box,
  Chip,
  InputAdornment,
  MenuItem,
  Paper,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material"

import SearchOutlined from "@mui/icons-material/SearchOutlined"

import { useConfirm } from "../components/ConfirmProvider"

import CountUp from "../components/CountUp"

import { flashElement, popElement } from "../motion/motion"

import { useOnChange } from "../motion/useMotion"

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

// Show a sale's status, and point it out when it changes.

function StatusChip({ status }: { status: SalesRecord["status"] }) {
  const ref = useRef<HTMLDivElement>(null)

  useOnChange(status, () => {
    popElement(ref.current)

    flashElement(
      ref.current?.closest("tr") ?? null,
      status === "Paid" ? "var(--ok-bg)" : "var(--surface-2)",
    )
  })

  return (
    <Chip
      ref={ref}
      size="small"
      label={status}
      color={
        status === "Unpaid" ? "warning" : status === "Paid" ? "primary" : "default"
      }
      variant={status === "Paid" ? "outlined" : "filled"}
    />
  )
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
        confirmLabel: "Hold to void",
        cancelLabel: "Keep it",
        tone: "danger",
        hold: true,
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
        confirmLabel: "Hold to delete",
        tone: "danger",
        hold: true,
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
      <div className="page-heading">
        <div>
          <h1 className="f-regular">Sales History</h1>
          <p className="f-regular">
            Review and search recorded customer transactions.
          </p>
        </div>
      </div>

      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" },
          gap: 2,
        }}
      >
        <article className="metric-card">
          <div>
            <span className="f-medium">Paid sales</span>
          </div>
          <strong className="f-semibold">
            <CountUp value={totalSales} format={currency.format} />
          </strong>
          <small className="f-regular">For the selected date range</small>
        </article>
        <article className="metric-card">
          <div>
            <span className="f-medium">Paid transactions</span>
          </div>
          <strong className="f-semibold">
            <CountUp value={paidRecords.length} format={(count) => count.toFixed(0)} />
          </strong>
          <small className="f-regular">{totalRefills} refills sold</small>
        </article>
        <article className="metric-card">
          <div>
            <span className="f-medium">Average sale</span>
          </div>
          <strong className="f-semibold">
            <CountUp value={averageSale} format={currency.format} />
          </strong>
          <small className="f-regular">Per paid transaction</small>
        </article>
      </Box>

      <Paper
        variant="outlined"
        sx={{ overflow: "hidden", borderColor: "var(--line)", borderRadius: 3 }}
      >
        <Box
          sx={{
            display: "flex",

            flexDirection: { xs: "column", sm: "row" },

            alignItems: { xs: "stretch", sm: "center" },

            justifyContent: "space-between",

            gap: 2,

            p: { xs: 2, sm: 3 },
          }}
        >
          <div>
            <Typography
              component="h2"
              sx={{ color: "text.primary", fontSize: 16, fontWeight: 600 }}
            >
              Transactions
            </Typography>
            <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 12 }}>
              {filteredRecords.length}{" "}
              {filteredRecords.length === 1 ? "record" : "records"}
            </Typography>
          </div>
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
        </Box>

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
                      sx={{
                        backgroundColor: "var(--surface-2)",

                        color: "text.secondary",

                        fontSize: 12,

                        fontWeight: 500,

                        whiteSpace: "nowrap",
                      }}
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
                  sx={{
                    opacity: record.status === "Voided" ? 0.55 : 1,
                    transition: "opacity 0.3s ease",
                  }}
                >
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    <Typography sx={{ color: "text.primary", fontSize: 13 }}>
                      {formatDate(record.date)}
                    </Typography>
                    <Typography sx={{ color: "text.secondary", fontSize: 11 }}>
                      {record.time}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ color: "text.primary", fontSize: 13 }}>
                    {record.customer}
                  </TableCell>
                  <TableCell sx={{ color: "text.primary", fontSize: 13 }}>
                    {record.refills}
                  </TableCell>
                  <TableCell
                    align="right"
                    sx={{
                      color: "text.primary",
                      fontSize: 13,
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                    }}
                  >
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
                    <StatusChip status={record.status} />
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: "flex", gap: 1 }}>
                      {record.status === "Unpaid" && (
                        <Button
                          size="small"
                          variant="contained"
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
      </Paper>
    </main>
  )
}
