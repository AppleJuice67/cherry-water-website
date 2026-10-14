import type { SvgIconComponent } from "@mui/icons-material";
import AttachMoneyOutlined from "@mui/icons-material/AttachMoneyOutlined";
import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import TrendingUpOutlined from "@mui/icons-material/TrendingUpOutlined";

export const metrics: {
  label: string;
  icon: SvgIconComponent;
  dark?: boolean;
}[] = [
  { label: "Today's Sales", icon: PaymentsOutlined },
  { label: "Orders", icon: ReceiptLongOutlined },
  { label: "Expenses", icon: AttachMoneyOutlined },
  { label: "Sales Minus Expenses", icon: TrendingUpOutlined, dark: true },
];
