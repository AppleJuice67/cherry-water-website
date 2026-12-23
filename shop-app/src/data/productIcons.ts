import type { SvgIconComponent } from "@mui/icons-material"

import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined"

import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined"

import OpacityOutlined from "@mui/icons-material/OpacityOutlined"

import WaterDropOutlined from "@mui/icons-material/WaterDropOutlined"

// The icon for each product. Names and prices come from the data on the device.

const productIcons: Record<string, SvgIconComponent> = {
  pickup: WaterDropOutlined,
  delivery: LocalShippingOutlined,
  "15l": OpacityOutlined,
  mineral: WaterDropOutlined,
  empty: Inventory2Outlined,
}

export function productIcon(productId: string): SvgIconComponent {
  return productIcons[productId] ?? WaterDropOutlined
}
