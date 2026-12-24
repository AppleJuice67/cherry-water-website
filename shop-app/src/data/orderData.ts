import type { SvgIconComponent } from "@mui/icons-material"

import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined"

import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined"

import OpacityOutlined from "@mui/icons-material/OpacityOutlined"

import WaterDropOutlined from "@mui/icons-material/WaterDropOutlined"

export type Product = {
  id: string

  name: string

  description: string

  price: number

  icon: SvgIconComponent
}

// Define the product cards shown at checkout; the API verifies saved prices.

export const products: Product[] = [
  {
    id: "pickup",
    name: "20L Gallon Pickup",
    description: "Refill · Customer pickup",
    price: 30,
    icon: WaterDropOutlined,
  },

  {
    id: "delivery",
    name: "20L Gallon Delivery",
    description: "Refill · Delivery included",
    price: 35,
    icon: LocalShippingOutlined,
  },

  {
    id: "15l",
    name: "15L Container",
    description: "15-liter water refill",
    price: 15,
    icon: OpacityOutlined,
  },

  {
    id: "mineral",
    name: "Water Container with Mineral Water",
    description: "Container + mineral water",
    price: 220,
    icon: WaterDropOutlined,
  },

  {
    id: "empty",
    name: "Empty Water Container",
    description: "Container only · No water",
    price: 200,
    icon: Inventory2Outlined,
  },
]
