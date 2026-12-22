import type { SvgIconComponent } from "@mui/icons-material"

import AttachMoneyOutlined from "@mui/icons-material/AttachMoneyOutlined"

import PaymentsOutlined from "@mui/icons-material/PaymentsOutlined"

import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined"

import TrendingUpOutlined from "@mui/icons-material/TrendingUpOutlined"

// Define metric labels and icons; Dashboard fills in the selected-period values.

export const metrics: {
  label: string

  icon: SvgIconComponent

  dark?: boolean

  value: string

  detail: string
}[] = [
  { label: "Today's Sales", icon: PaymentsOutlined, value: "", detail: "" },

  { label: "Orders", icon: ReceiptLongOutlined, value: "", detail: "" },

  { label: "Expenses", icon: AttachMoneyOutlined, value: "", detail: "" },

  {
    label: "Sales Minus Expenses",
    icon: TrendingUpOutlined,
    dark: true,
    value: "",
    detail: "",
  },
]
