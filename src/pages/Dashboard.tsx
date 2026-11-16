import { lazy, Suspense, useEffect, useState, type CSSProperties } from "react"

import { Button, ToggleButton, ToggleButtonGroup } from "@mui/material"

import AddShoppingCartOutlined from "@mui/icons-material/AddShoppingCartOutlined"

import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined"

import UpdateOutlined from "@mui/icons-material/UpdateOutlined"

import dayjs from "dayjs"

import type { DashboardRange } from "../api/dashboard"

import { metrics } from "../data/dashboardData"

import type { ExpenseRow, SalesRecord } from "../types"

const DatePicker = lazy(() =>
  import("@mui/x-date-pickers/DatePicker").then(({ DatePicker }) => ({
    default: DatePicker,
  })),
)

const currency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
})

const wholeCurrency = new Intl.NumberFormat("en-PH", {
  style: "currency",

  currency: "PHP",

  maximumFractionDigits: 0,
})

type ChartDay = {
  amount: number
  label: string
}

// Ring showing how much of the period's sales is kept after expenses.

function KeptRing({ percent }: { percent: number }) {
  const circumference = 2 * Math.PI * 34

  const [shownPercent, setShownPercent] = useState(0)

  useEffect(() => {
    setShownPercent(percent)
  }, [percent])

  return (
    <svg
      className="metric-ring"
      width="88"
      height="88"
      viewBox="0 0 88 88"
      role="img"
      aria-label={`${percent} percent of sales kept after expenses`}
    >
      <circle cx="44" cy="44" r="34" fill="none" stroke="#26304a" strokeWidth="9" />
      <circle
        cx="44"
        cy="44"
        r="34"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="9"
        strokeLinecap="round"
        strokeDasharray={`${(circumference * shownPercent) / 100} ${circumference}`}
        transform="rotate(-90 44 44)"
        style={{ transition: "stroke-dasharray 0.4s ease-out" }}
      />
      <text
        x="44"
        y="50"
        textAnchor="middle"
        fill="var(--hero-text)"
        fontSize="17"
        fontWeight="700"
        fontFamily="Space Grotesk, sans-serif"
      >
        {percent}%
      </text>
    </svg>
  )
}

// Group paid sales by month for the all-time chart.

function getMonthlySales(records: SalesRecord[], today: string): ChartDay[] {
  const monthlyTotals = new Map<string, number>()

  for (const record of records) {
    const month = record.date.slice(0, 7)

    monthlyTotals.set(month, (monthlyTotals.get(month) ?? 0) + record.amount)
  }

  const firstSaleDate = records.reduce(
    (earliest, record) => (record.date < earliest ? record.date : earliest),

    today,
  )

  const month = new Date(`${firstSaleDate.slice(0, 7)}-01T00:00:00Z`)

  const lastMonth = new Date(`${today.slice(0, 7)}-01-01T00:00:00Z`)

  const monthlySales: ChartDay[] = []

  while (month <= lastMonth) {
    const key = month.toISOString().slice(0, 7)

    monthlySales.push({
      amount: monthlyTotals.get(key) ?? 0,

      label: new Intl.DateTimeFormat("en", {
        month: "short",

        year: "2-digit",

        timeZone: "UTC",
      }).format(month),
    })

    month.setUTCMonth(month.getUTCMonth() + 1)
  }

  return monthlySales
}

// Build one chart bar per date in the seven-day dashboard period.

function getWeeklySales(records: SalesRecord[], today: string): ChartDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T00:00:00Z`)

    date.setUTCDate(date.getUTCDate() - (6 - index))

    const dateKey = date.toISOString().slice(0, 10)

    return {
      amount: records

        .filter((record) => record.date === dateKey)

        .reduce((total, record) => total + record.amount, 0),

      label:
        new Intl.DateTimeFormat("en", {
          weekday: "short",
          timeZone: "UTC",
        }).format(date) + ` ${date.getUTCDate()}`,
    }
  })
}

// Show period-filtered sales, expense summaries, and shortcuts to other workflows.

export default function Dashboard({
  onNewOrder,

  onViewSalesHistory,

  onViewExpenses,

  dateRange,

  onDateRangeChange,

  selectedDate,

  onSelectedDateChange,

  today,

  salesRecords,

  expenses,

  expenseTotal,
}: {
  onNewOrder: () => void

  onViewSalesHistory: () => void

  onViewExpenses: () => void

  dateRange: DashboardRange

  onDateRangeChange: (range: DashboardRange) => void

  selectedDate: string

  onSelectedDateChange: (date: string) => void

  today: string

  salesRecords: SalesRecord[]

  expenses: ExpenseRow[]

  expenseTotal: number
}) {
  // Refunded sales stay visible, but only paid sales count toward sales totals.

  const paidRecords = salesRecords.filter((record) => record.status === "Paid")

  const totalSales = paidRecords.reduce(
    (total, record) => total + record.amount,
    0,
  )

  const totalUnits = paidRecords.reduce(
    (total, record) => total + record.refills,
    0,
  )

  const recentTransactions = salesRecords.slice(0, 5)

  const selectedDateLabel = new Intl.DateTimeFormat("en", {
    month: "short",

    day: "numeric",

    year: "numeric",

    timeZone: "UTC",
  }).format(new Date(`${selectedDate}T00:00:00Z`))

  const periodLabel =
    dateRange === "today"
      ? "today"
      : dateRange === "7days"
        ? "in the last 7 days"
        : dateRange === "date"
          ? `on ${selectedDateLabel}`
          : "all time"

  const chartTitle =
    dateRange === "today"
      ? "Today's sales"
      : dateRange === "7days"
        ? "Weekly sales"
        : dateRange === "date"
          ? `Sales on ${selectedDateLabel}`
          : "Monthly sales"

  const chartSales =
    dateRange === "all"
      ? getMonthlySales(paidRecords, today)
      : dateRange === "today" || dateRange === "date"
        ? [
            {
              amount: totalSales,

              label: new Intl.DateTimeFormat("en", {
                weekday: "short",
                timeZone: "UTC",
              })

                .format(
                  new Date(
                    `${dateRange === "date" ? selectedDate : today}T00:00:00Z`,
                  ),
                ),
            },
          ]
        : getWeeklySales(paidRecords, today)

  const chartTotal = chartSales.reduce((total, day) => total + day.amount, 0)

  const chartMaximum = Math.max(
    1000,
    Math.ceil(Math.max(...chartSales.map((day) => day.amount)) / 1000) * 1000,
  )

  const dashboardMetrics = metrics.map((metric) => {
    if (metric.label === "Today's Sales") {
      return {
        ...metric,

        label: dateRange === "today" ? "Today's Sales" : "Sales",

        value: currency.format(totalSales),

        detail: `${totalUnits} units sold ${periodLabel}`,
      }
    }

    if (metric.label === "Orders") {
      return {
        ...metric,
        value: String(salesRecords.length),
        detail: `Orders recorded ${periodLabel}`,
      }
    }

    if (metric.label === "Expenses") {
      const categoryLabel = expenses.length === 1 ? "category" : "categories"

      return {
        ...metric,
        value: currency.format(expenseTotal),
        detail: `${expenses.length} ${categoryLabel} recorded ${periodLabel}`,
      }
    }

    if (metric.label === "Sales Minus Expenses") {
      const net = totalSales - expenseTotal

      return {
        ...metric,
        value: currency.format(net),
        detail: `${currency.format(totalSales)} sales − ${currency.format(expenseTotal)} expenses`,
      }
    }

    return metric
  })

  // Share of sales left after expenses, shown as a ring on the net card.

  const keptPercent =
    totalSales > 0
      ? Math.max(
          0,
          Math.min(100, Math.round(((totalSales - expenseTotal) / totalSales) * 100)),
        )
      : 0

  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="f-regular">Dashboard</h1>
          <p className="f-regular">
            A clear view of your station’s business {periodLabel}.
          </p>
        </div>
        <div className="page-actions">
          <ToggleButtonGroup
            exclusive
            size="small"
            value={dateRange === "date" ? null : dateRange}
            aria-label="Dashboard date range"
            onChange={(_event, value: DashboardRange | null) => {
              if (value === "today" || value === "7days" || value === "all") {
                // Keep the calendar selection aligned when returning to today's dashboard.

                if (value === "today") onSelectedDateChange(today)

                onDateRangeChange(value)
              }
            }}
          >
            <ToggleButton value="today">Today</ToggleButton>
            <ToggleButton value="7days">7 days</ToggleButton>
            <ToggleButton value="all">All time</ToggleButton>
          </ToggleButtonGroup>
          <Suspense
            fallback={
              <Button
                variant="outlined"
                startIcon={<CalendarTodayOutlined />}
                disabled
              >
                {selectedDateLabel}
              </Button>
            }
          >
            <DatePicker
              value={dayjs(selectedDate)}
              maxDate={dayjs(today)}
              format="MMM D, YYYY"
              onChange={(value) => {
                if (value?.isValid()) {
                  onSelectedDateChange(value.format("YYYY-MM-DD"))

                  onDateRangeChange("date")
                }
              }}
              slotProps={{
                textField: {
                  size: "small",

                  sx: { width: 176 },
                },

                openPickerButton: {
                  "aria-label": "Choose sales date",
                },
              }}
            />
          </Suspense>
          <Button
            variant="contained"
            startIcon={<AddShoppingCartOutlined fontSize="small" />}
            onClick={onNewOrder}
          >
            New Order
          </Button>
        </div>
      </div>

      <section className="metric-grid">
        {dashboardMetrics.map((metric) => (
          <article
            className={`metric-card ${metric.dark ? "dark" : ""}`}
            key={metric.label}
          >
            <div>
              <span className="f-medium">{metric.label}</span>
              <metric.icon sx={{ fontSize: 18 }} />
            </div>
            <strong className="f-semibold">{metric.value}</strong>
            <small className="f-regular">{metric.detail}</small>
            {metric.dark && <KeptRing percent={keptPercent} />}
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <div className="dashboard-main">
          <article className="panel chart-card">
            <div className="panel-heading">
              <div>
                <h2 className="f-semibold">{chartTitle}</h2>
                <p className="f-regular">
                  {currency.format(chartTotal)} total sales
                </p>
              </div>
              <span className="date-range f-regular">
                {dateRange === "all"
                  ? "All time"
                  : dateRange === "date"
                    ? selectedDateLabel
                    : dateRange === "today"
                      ? new Intl.DateTimeFormat("en", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                          timeZone: "UTC",
                        }).format(new Date(`${today}T00:00:00Z`))
                      : `${chartSales[0].label} – ${chartSales[6].label}, ${new Date(`${today}T00:00:00Z`).getUTCFullYear()}`}
                <CalendarTodayOutlined sx={{ fontSize: 14 }} />
              </span>
            </div>
            <div className="chart">
              <div className="axis f-regular">
                <span>{wholeCurrency.format(chartMaximum)}</span>
                <span>{wholeCurrency.format(chartMaximum / 2)}</span>
                <span>{wholeCurrency.format(0)}</span>
              </div>
              <div className="plot">
                <i className="grid-line one" />
                <i className="grid-line two" />
                <i className="grid-line three" />
                {chartSales.map(({ amount, label }, index) => (
                  <div
                    className={`bar-column ${
                      index === chartSales.length - 1 ? "current" : ""
                    }`}
                    key={label}
                    style={{ "--i": index } as CSSProperties}
                  >
                    <div className="bar-area">
                      <span
                        className={
                          index === chartSales.length - 1
                            ? "f-semibold"
                            : "f-regular"
                        }
                      >
                        {wholeCurrency.format(amount)}
                      </span>
                      <b
                        style={{
                          height: `${
                            amount === 0
                              ? 0
                              : Math.max(3, (amount / chartMaximum) * 100)
                          }%`,
                        }}
                      />
                    </div>
                    <span
                      className={
                        index === chartSales.length - 1
                          ? "f-semibold"
                          : "f-regular"
                      }
                    >
                      {label}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </article>

          <article className="panel transaction-card">
            <div className="table-title">
              <h2 className="f-semibold">Recent transactions</h2>
              <button
                className="text-button f-semibold"
                onClick={onViewSalesHistory}
              >
                View sales history →
              </button>
            </div>
            <div className="transaction-head f-regular">
              <span>Time</span>
              <span>Customer</span>
              <span>Refills</span>
              <span>Amount</span>
              <span>Status</span>
            </div>
            {recentTransactions.map((record) => (
              <div className="transaction-row" key={record.id}>
                <span>
                  <strong className="f-medium">{record.time}</strong>
                </span>
                <span className="f-regular">{record.customer}</span>
                <span className="f-regular">{record.refills}</span>
                <strong className="f-medium amount">
                  {currency.format(record.amount)}
                </strong>
                <em className="f-medium">{record.status}</em>
              </div>
            ))}
            {recentTransactions.length === 0 && (
              <p className="table-note f-regular">
                No orders recorded {periodLabel}.
              </p>
            )}
            {recentTransactions.length > 0 && (
              <p className="table-note f-regular">
                Showing the latest {recentTransactions.length} of{" "}
                {salesRecords.length} orders {periodLabel} · 5-gallon purified
                refills
              </p>
            )}
          </article>
        </div>

        <aside className="dashboard-side">
          <article className="panel expense-card">
            <div className="panel-heading">
              <h2 className="f-semibold">
                {dateRange === "today" ? "Today's expenses" : "Expenses"}
              </h2>
              <button
                className="text-button f-semibold"
                onClick={onViewExpenses}
              >
                View all
              </button>
            </div>
            {expenses.map((expense) => (
              <div className="expense-row" key={expense.name}>
                <span className="f-regular">{expense.name}</span>
                <strong className="f-medium">
                  {currency.format(expense.amount)}
                </strong>
              </div>
            ))}
            {expenses.length === 0 && (
              <p className="f-regular">No expenses recorded {periodLabel}.</p>
            )}
            <div className="expense-total">
              <strong className="f-semibold">Total expenses</strong>
              <strong className="f-semibold">
                {currency.format(expenseTotal)}
              </strong>
            </div>
          </article>
          <p className="update f-regular">
            <UpdateOutlined sx={{ fontSize: 12 }} /> Data loaded from the
            database
          </p>
        </aside>
      </section>
    </main>
  )
}
