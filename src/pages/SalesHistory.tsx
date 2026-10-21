import { useMemo, useState } from "react";
import {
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
} from "@mui/material";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import type { SalesRecord } from "../types";

type DateFilter = "all" | "today" | "week";

const currency = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export default function SalesHistory({
  records,
  today,
}: {
  records: SalesRecord[];
  today: string;
}) {
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");

  const filteredRecords = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const weekStart = new Date(`${today}T00:00:00Z`);
    weekStart.setUTCDate(weekStart.getUTCDate() - 6);
    const firstDayOfWeek = weekStart.toISOString().slice(0, 10);

    return records.filter((record) => {
      const matchesSearch =
        !normalizedSearch ||
        record.id.toLowerCase().includes(normalizedSearch) ||
        record.customer.toLowerCase().includes(normalizedSearch) ||
        record.paymentMethod.toLowerCase().includes(normalizedSearch);
      const matchesDate =
        dateFilter === "all" ||
        (dateFilter === "today" && record.date === today) ||
        (dateFilter === "week" && record.date >= firstDayOfWeek && record.date <= today);
      return matchesSearch && matchesDate;
    });
  }, [records, search, dateFilter, today]);

  const paidRecords = filteredRecords.filter((record) => record.status === "Paid");
  const totalSales = paidRecords.reduce((total, record) => total + record.amount, 0);
  const totalRefills = paidRecords.reduce((total, record) => total + record.refills, 0);
  const averageSale = paidRecords.length ? totalSales / paidRecords.length : 0;

  return (
    <main className="page-content">
      <div className="page-heading">
        <div>
          <h1 className="f-regular">Sales History</h1>
          <p className="f-regular">Review and search recorded customer transactions.</p>
        </div>
      </div>

      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "repeat(3, minmax(0, 1fr))" }, gap: 2 }}>
        <article className="metric-card">
          <div><span className="f-medium">Paid sales</span></div>
          <strong className="f-semibold">{currency.format(totalSales)}</strong>
          <small className="f-regular">For the selected date range</small>
        </article>
        <article className="metric-card">
          <div><span className="f-medium">Paid transactions</span></div>
          <strong className="f-semibold">{paidRecords.length}</strong>
          <small className="f-regular">{totalRefills} refills sold</small>
        </article>
        <article className="metric-card">
          <div><span className="f-medium">Average sale</span></div>
          <strong className="f-semibold">{currency.format(averageSale)}</strong>
          <small className="f-regular">Per paid transaction</small>
        </article>
      </Box>

      <Paper variant="outlined" sx={{ overflow: "hidden", borderColor: "#e5eaf1", borderRadius: 3 }}>
        <Box sx={{
          display: "flex",
          flexDirection: { xs: "column", sm: "row" },
          alignItems: { xs: "stretch", sm: "center" },
          justifyContent: "space-between",
          gap: 2,
          p: { xs: 2, sm: 3 },
        }}>
          <div>
            <Typography component="h2" sx={{ color: "text.primary", fontSize: 16, fontWeight: 600 }}>
              Transactions
            </Typography>
            <Typography sx={{ mt: 0.5, color: "text.secondary", fontSize: 12 }}>
              {filteredRecords.length} {filteredRecords.length === 1 ? "record" : "records"}
            </Typography>
          </div>
          <Box sx={{
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            gap: 1.5,
            width: { xs: "100%", sm: "auto" },
          }}>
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
            <Select
              size="small"
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value as DateFilter)}
              aria-label="Filter sales by date"
              sx={{ minWidth: 150 }}
            >
              <MenuItem value="all">All dates</MenuItem>
              <MenuItem value="today">Today</MenuItem>
              <MenuItem value="week">Last 7 days</MenuItem>
            </Select>
          </Box>
        </Box>

        <TableContainer sx={{ maxHeight: 560 }}>
          <Table stickyHeader aria-label="Sales history">
            <TableHead>
              <TableRow>
                {["Date", "Customer", "Refills", "Amount", "Status"].map((heading) => (
                  <TableCell
                    key={heading}
                    sx={{
                      backgroundColor: "#f8fafc",
                      color: "text.secondary",
                      fontSize: 12,
                      fontWeight: 500,
                      whiteSpace: "nowrap",
                    }}
                    align={heading === "Amount" ? "right" : "left"}
                  >
                    {heading}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredRecords.map((record) => (
                <TableRow key={record.id} hover>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    <Typography sx={{ color: "text.primary", fontSize: 13 }}>{formatDate(record.date)}</Typography>
                    <Typography sx={{ color: "text.secondary", fontSize: 11 }}>{record.time}</Typography>
                  </TableCell>
                  <TableCell sx={{ color: "text.primary", fontSize: 13 }}>{record.customer}</TableCell>
                  <TableCell sx={{ color: "text.primary", fontSize: 13 }}>{record.refills}</TableCell>
                  <TableCell align="right" sx={{ color: "text.primary", fontSize: 13, fontWeight: 600, whiteSpace: "nowrap" }}>
                    {currency.format(record.amount)}
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={record.status}
                      color={record.status === "Paid" ? "primary" : "default"}
                      variant={record.status === "Paid" ? "outlined" : "filled"}
                    />
                  </TableCell>
                </TableRow>
              ))}
              {filteredRecords.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6, color: "text.secondary" }}>
                    No sales match your search and date filter.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Paper>
    </main>
  );
}
