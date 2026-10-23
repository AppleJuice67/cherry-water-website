import { Button } from "@mui/material";
import AddShoppingCartOutlined from "@mui/icons-material/AddShoppingCartOutlined";
import CalendarTodayOutlined from "@mui/icons-material/CalendarTodayOutlined";
import UpdateOutlined from "@mui/icons-material/UpdateOutlined";
import { metrics } from "../data/dashboardData";
import type { ExpenseRow, SalesRecord } from "../types";

const currency = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });
const wholeCurrency = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

// Build the dashboard's sales and expense summaries from the data loaded by the app.
export default function Dashboard({
  onNewOrder,
  onViewSalesHistory,
  onViewExpenses,
  today,
  salesRecords,
  dailyExpenses,
  expenseTotal,
}: {
  onNewOrder: () => void;
  onViewSalesHistory: () => void;
  onViewExpenses: () => void;
  today: string;
  salesRecords: SalesRecord[];
  dailyExpenses: ExpenseRow[];
  expenseTotal: number;
}) {
  const todayRecords = salesRecords.filter((record) => record.date === today);
  // Refunded orders remain visible in the activity list but do not add to sales totals.
  const paidTodayRecords = todayRecords.filter((record) => record.status === "Paid");
  const todaySales = paidTodayRecords.reduce((total, record) => total + record.amount, 0);
  const todayUnits = paidTodayRecords.reduce((total, record) => total + record.refills, 0);
  const recentTransactions = todayRecords.slice(0, 5);
  // Use UTC consistently so the chart's date keys match the API's YYYY-MM-DD dates.
  const weeklySales = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (6 - index));
    const key = date.toISOString().slice(0, 10);
    return {
      amount: salesRecords
        .filter((record) => record.date === key && record.status === "Paid")
        .reduce((total, record) => total + record.amount, 0),
      day: new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" }).format(date)
        + ` ${date.getUTCDate()}`,
    };
  });
  const weeklyTotal = weeklySales.reduce((total, day) => total + day.amount, 0);
  const chartMaximum = Math.max(1000, Math.ceil(Math.max(...weeklySales.map((day) => day.amount)) / 1000) * 1000);
  const dashboardMetrics = metrics.map((metric) => {
    if (metric.label === "Today's Sales") {
      return {
        ...metric,
        value: currency.format(todaySales),
        detail: `${todayUnits} units sold`,
      };
    }
    if (metric.label === "Orders") {
      return { ...metric, value: String(todayRecords.length), detail: "Orders recorded today" };
    }
    if (metric.label === "Expenses") {
      const categoryLabel = dailyExpenses.length === 1 ? "category" : "categories";
      return { ...metric, value: currency.format(expenseTotal), detail: `${dailyExpenses.length} ${categoryLabel} recorded today` };
    }
    if (metric.label === "Sales Minus Expenses") {
      const net = todaySales - expenseTotal;
      return { ...metric, value: currency.format(net), detail: `${currency.format(todaySales)} sales − ${currency.format(expenseTotal)} expenses` };
    }
    return metric;
  });

  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="f-regular">Dashboard</h1>
          <p className="f-regular">A clear view of your station’s business today.</p>
        </div>
        <div className="page-actions">
          <Button variant="outlined" startIcon={<CalendarTodayOutlined fontSize="small" />}>Today</Button>
          <Button variant="contained" startIcon={<AddShoppingCartOutlined fontSize="small" />} onClick={onNewOrder}>
            New Order
          </Button>
        </div>
      </div>

      <section className="metric-grid">
        {dashboardMetrics.map((metric) => (
          <article className={`metric-card ${metric.dark ? "dark" : ""}`} key={metric.label}>
            <div>
              <span className="f-medium">{metric.label}</span>
              <metric.icon sx={{ fontSize: 18 }} />
            </div>
            <strong className="f-semibold">{metric.value}</strong>
            <small className="f-regular">{metric.detail}</small>
          </article>
        ))}
      </section>

      <section className="dashboard-grid">
        <div className="dashboard-main">
          <article className="panel chart-card">
            <div className="panel-heading">
              <div>
                <h2 className="f-semibold">Weekly sales</h2>
                <p className="f-regular">{currency.format(weeklyTotal)} total sales</p>
              </div>
              <span className="date-range f-regular">
                {weeklySales[0].day} – {weeklySales[6].day},{" "}
                {new Date(`${today}T00:00:00Z`).getUTCFullYear()}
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
                <i className="grid-line one" /><i className="grid-line two" /><i className="grid-line three" />
                {weeklySales.map(({ amount, day }, index) => (
                  <div className={`bar-column ${index === weeklySales.length - 1 ? "current" : ""}`} key={day}>
                    <div className="bar-area">
                      <span className={index === weeklySales.length - 1 ? "f-semibold" : "f-regular"}>{wholeCurrency.format(amount)}</span>
                      <b style={{ height: `${amount === 0 ? 0 : Math.max(3, amount / chartMaximum * 100)}%` }} />
                    </div>
                    <span className={index === weeklySales.length - 1 ? "f-semibold" : "f-regular"}>{day}</span>
                  </div>
                ))}
              </div>
            </div>
          </article>

          <article className="panel transaction-card">
            <div className="table-title">
              <h2 className="f-semibold">Recent transactions</h2>
              <button className="text-button f-semibold" onClick={onViewSalesHistory}>View sales history →</button>
            </div>
            <div className="transaction-head f-regular">
              <span>Time</span><span>Customer</span><span>Refills</span><span>Amount</span><span>Status</span>
            </div>
            {recentTransactions.map((record) => (
              <div className="transaction-row" key={record.id}>
                <span><strong className="f-medium">{record.time}</strong></span>
                <span className="f-regular">{record.customer}</span>
                <span className="f-regular">{record.refills}</span>
                <strong className="f-medium amount">{currency.format(record.amount)}</strong>
                <em className="f-medium">{record.status}</em>
              </div>
            ))}
            {recentTransactions.length === 0 && <p className="table-note f-regular">No orders recorded today.</p>}
            {recentTransactions.length > 0 && (
              <p className="table-note f-regular">
                Showing the latest {recentTransactions.length} of {todayRecords.length} orders today · 5-gallon purified refills
              </p>
            )}
          </article>
        </div>

        <aside className="dashboard-side">
          <article className="panel expense-card">
            <div className="panel-heading">
              <h2 className="f-semibold">Today's expenses</h2>
              <button className="text-button f-semibold" onClick={onViewExpenses}>View all</button>
            </div>
            {dailyExpenses.map((expense) => (
              <div className="expense-row" key={expense.name}>
                <span className="f-regular">{expense.name}</span>
                <strong className="f-medium">{currency.format(expense.amount)}</strong>
              </div>
            ))}
            {dailyExpenses.length === 0 && <p className="f-regular">No expenses recorded today.</p>}
            <div className="expense-total">
              <strong className="f-semibold">Total expenses</strong>
              <strong className="f-semibold">{currency.format(expenseTotal)}</strong>
            </div>
          </article>
          <p className="update f-regular"><UpdateOutlined sx={{ fontSize: 12 }} /> Data loaded from the database</p>
        </aside>
      </section>
    </main>
  );
}
