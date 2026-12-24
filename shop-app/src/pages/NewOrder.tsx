import { useMemo, useRef, useState, type FormEvent } from "react"

import { TransitionGroup } from "react-transition-group"

import {
  Alert,
  Autocomplete,
  Button,
  Collapse,
  Fade,
  InputAdornment,
  Snackbar,
  TextField,
} from "@mui/material"

import AddCircleOutline from "@mui/icons-material/AddCircleOutlineOutlined"

import AddOutlined from "@mui/icons-material/AddOutlined"

import AttachMoneyOutlined from "@mui/icons-material/AttachMoneyOutlined"

import CheckCircleOutline from "@mui/icons-material/CheckCircleOutlineOutlined"

import DeleteOutline from "@mui/icons-material/DeleteOutlined"

import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined"

import RemoveOutlined from "@mui/icons-material/RemoveOutlined"

import EditOutlined from "@mui/icons-material/EditOutlined"

import RestartAltOutlined from "@mui/icons-material/RestartAltOutlined"

import SearchOutlined from "@mui/icons-material/SearchOutlined"

import CountUp from "../components/CountUp"

import OrderDone, { type DoneOrder } from "../components/OrderDone"

import RollingNumber from "../components/RollingNumber"

import { flyDrop, prefersReducedMotion } from "../motion/motion"

import { deliveryNote, formatPrice } from "../data/prices"

import { productIcon } from "../data/productIcons"

import type { OrderItem, Product } from "../types"

// Icon color per product, so pickup, delivery, and containers are easy to tell apart.

const tones: Record<string, "cyan" | "amber" | "slate"> = {
  pickup: "cyan",
  "15l": "cyan",
  delivery: "amber",
  mineral: "slate",
  empty: "slate",
}

const cashShortcuts = [50, 100, 200, 500, 1000]

const pesos = (value: number) => `₱${value.toFixed(2)}`

// Build an order from the product catalog and collect cash payment details.

export default function NewOrder({
  products,
  onCompleteOrder,
  onEditPrices,
  customerNames = [],
}: {
  products: Product[]
  onEditPrices: () => void
  onCompleteOrder: (
    items: OrderItem[],
    customer: string,
    paid: boolean,
  ) => Promise<void>
  // Every saved customer, newest first. The newest few appear as one-tap chips.
  customerNames?: string[]
}) {
  const [lines, setLines] = useState<OrderItem[]>([])

  // Always charge the current price, even if it changed after the item was added.

  const items = lines.map((line) => {
    const product = products.find(({ id }) => id === line.id)

    return product ? { ...line, price: product.price } : line
  })

  const [search, setSearch] = useState("")

  const [customAmount, setCustomAmount] = useState("")

  const [customRefills, setCustomRefills] = useState("1")

  // null means "exact amount", so a new order never starts with leftover change.

  const [cash, setCash] = useState<number | null>(null)

  const [customer, setCustomer] = useState("Walk-in customer")

  const [isSubmitting, setIsSubmitting] = useState(false)

  const [submitError, setSubmitError] = useState("")

  const [completedMessage, setCompletedMessage] = useState("")

  // The water that fills the order panel after a save. The order stays here while it
  // fades out, so the words do not disappear first.

  const [doneOrder, setDoneOrder] = useState<DoneOrder | null>(null)

  const [showDone, setShowDone] = useState(false)

  const orderCountRef = useRef<HTMLParagraphElement>(null)

  const subtotal = items.reduce(
    (total, item) => total + (item.totalAmount ?? item.price * item.quantity),

    0,
  )

  const cashReceived = cash ?? subtotal

  const change = Math.max(cashReceived - subtotal, 0)

  const hasDelivery = items.some((item) => item.id === "delivery")

  const itemCount = items.reduce((total, item) => total + item.quantity, 0)

  const customAmountValue = Number(customAmount)

  const customRefillsValue = Number(customRefills)

  const isCustomAmountValid =
    customAmount.trim() !== "" &&
    Number.isFinite(customAmountValue) &&
    customAmountValue > 0

  const isCustomRefillsValid =
    customRefills.trim() !== "" &&
    Number.isSafeInteger(customRefillsValue) &&
    customRefillsValue > 0

  const filteredProducts = useMemo(
    () =>
      products.filter((product) =>
        product.name.toLowerCase().includes(search.toLowerCase()),
      ),

    [products, search],
  )

  // Send a drop to the order, and clear away the last order's water if it is still there.

  function showAdded(from: Element) {
    setShowDone(false)

    flyDrop(from, orderCountRef.current)
  }

  // Change an order line's quantity and remove it when it reaches zero.

  function updateQuantity(id: string, change: number) {
    setLines((current) =>
      current

        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + change } : item,
        )

        .filter((item) => item.quantity > 0),
    )
  }

  // Add one catalog product or increment its existing order line.

  function addProduct(product: Product, from: Element) {
    showAdded(from)

    setLines((current) => {
      const existing = current.find((item) => item.id === product.id)

      return existing
        ? current.map((item) =>
            item.id === product.id
              ? { ...item, quantity: item.quantity + 1 }
              : item,
          )
        : [
            ...current,
            {
              id: product.id,
              name: product.name,
              price: product.price,
              quantity: 1,
            },
          ]
    })
  }

  // Add a custom-priced line while retaining its total charge and refill count.

  function addCustomSale(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!isCustomAmountValid || !isCustomRefillsValid) return

    showAdded(event.currentTarget)

    setLines((current) => [
      ...current,

      {
        id: `custom-sale:${crypto.randomUUID()}`,

        name: "Custom sale",

        price: customAmountValue / customRefillsValue,

        quantity: customRefillsValue,

        totalAmount: customAmountValue,
      },
    ])

    setCustomAmount("")

    setCustomRefills("1")
  }

  // Save the order, clearing it only after the save succeeds.

  async function saveOrder(paid: boolean) {
    setIsSubmitting(true)

    setSubmitError("")

    try {
      const total = subtotal
      const changeDue = change

      await onCompleteOrder(
        items,
        customer.trim() || "Walk-in customer",
        paid,
      )

      resetOrder()

      if (!prefersReducedMotion()) {
        setDoneOrder({ paid, change: paid ? changeDue : 0 })

        setShowDone(true)
      }

      setCompletedMessage(
        paid
          ? `Order complete · ₱${total.toFixed(2)}${
              changeDue > 0 ? ` · Change ₱${changeDue.toFixed(2)}` : ""
            }`
          : `Saved as unpaid · ₱${total.toFixed(2)}. Mark it paid in Sales History when the customer pays.`,
      )
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : "Could not save this order.",
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  // Clear the current order and restore checkout defaults.

  function resetOrder() {
    setLines([])

    setCustomAmount("")

    setCustomRefills("1")

    setCash(null)

    setSearch("")

    setCustomer("Walk-in customer")

    setSubmitError("")
  }

  return (
    <main className="page-content order-page">
      <div className="page-heading">
        <div>
          <h1 className="f-regular">New Order</h1>
          <p className="f-regular">
            Select products, review the order, and collect cash.
          </p>
        </div>
        <div className="page-actions">
          <Button
            variant="outlined"
            startIcon={<EditOutlined />}
            onClick={onEditPrices}
          >
            Edit prices
          </Button>
          <Button
            variant="outlined"
            startIcon={<RestartAltOutlined />}
            onClick={resetOrder}
          >
            Reset order
          </Button>
        </div>
      </div>

      <section className="checkout-layout">
        <div className="catalog">
          <div className="customer-strip">
            <span className="f-medium">Customer</span>
            {["Walk-in customer", ...customerNames.slice(0, 6)].map((name) => (
              <button
                key={name}
                title={name}
                className={`chip-button f-medium ${customer === name ? "selected" : ""}`}
                onClick={() => setCustomer(name)}
              >
                {name}
              </button>
            ))}
          </div>

          <TextField
            fullWidth
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlined fontSize="small" color="action" />
                  </InputAdornment>
                ),
              },
            }}
            sx={{ "& .MuiOutlinedInput-root": { height: 52 } }}
          />

          <div className="product-grid">
            {filteredProducts.map((product) => {
              const inOrder =
                items.find((item) => item.id === product.id)?.quantity ?? 0

              const ProductIcon = productIcon(product.id)

              return (
                <div
                  className={`product-card tone-${tones[product.id] ?? "cyan"} ${inOrder ? "selected" : ""}`}
                  key={product.id}
                >
                  <button
                    className="product-main"
                    onClick={(event) =>
                      addProduct(
                        product,
                        event.currentTarget.querySelector("i") ?? event.currentTarget,
                      )
                    }
                  >
                    <span className="product-status">
                      <i key={inOrder}>
                        <ProductIcon sx={{ fontSize: 24 }} />
                      </i>
                      {!inOrder && <AddCircleOutline sx={{ fontSize: 24 }} />}
                    </span>
                    <span className="product-copy">
                      <strong className="f-semibold">{product.name}</strong>
                      <small className="f-regular">{product.description}</small>
                    </span>
                    <b className="product-price">{formatPrice(product.price)}</b>
                  </button>
                  {inOrder > 0 && (
                    <span className="tile-stepper">
                      <button
                        aria-label={`Decrease ${product.name}`}
                        onClick={() => updateQuantity(product.id, -1)}
                      >
                        <RemoveOutlined />
                      </button>
                      <RollingNumber value={inOrder} />
                      <button
                        aria-label={`Increase ${product.name}`}
                        onClick={(event) => {
                          showAdded(event.currentTarget)

                          updateQuantity(product.id, 1)
                        }}
                      >
                        <AddOutlined />
                      </button>
                    </span>
                  )}
                </div>
              )
            })}

            {!search && (
              <form
                className="product-card custom-sale-card"
                onSubmit={addCustomSale}
              >
                <span className="product-status">
                  <i>
                    <AttachMoneyOutlined sx={{ fontSize: 24 }} />
                  </i>
                </span>
                <span className="product-copy">
                  <strong className="f-semibold">Custom Sale</strong>
                  <small className="f-regular">
                    Set the total charge and refill count
                  </small>
                </span>
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Total amount to charge"
                  value={customAmount}
                  onChange={(event) => setCustomAmount(event.target.value)}
                  slotProps={{ htmlInput: { min: "0.01", step: "0.01" } }}
                />
                <TextField
                  fullWidth
                  size="small"
                  type="number"
                  label="Number of refills"
                  value={customRefills}
                  onChange={(event) => setCustomRefills(event.target.value)}
                  slotProps={{ htmlInput: { min: 1, step: 1 } }}
                />
                <Button
                  type="submit"
                  variant="contained"
                  disabled={!isCustomAmountValid || !isCustomRefillsValid}
                  startIcon={<AddCircleOutline />}
                  sx={{ alignSelf: "flex-start" }}
                >
                  Add custom sale
                </Button>
              </form>
            )}
          </div>
        </div>

        <aside className="order-card">
          <div className="order-heading">
            <div>
              <h2 className="f-semibold">Current order</h2>
              <p ref={orderCountRef} className="order-count f-regular">
                {items.length} products · {itemCount} items
              </p>
            </div>
            <button
              className="text-button f-semibold"
              onClick={() => setLines([])}
            >
              Clear all
            </button>
          </div>

          <div className="order-body">
            <div className="order-items">
              {items.length === 0 && (
                <p className="empty-order f-regular">
                  Select a product to begin this order.
                </p>
              )}
              <TransitionGroup component={null}>
                {items.map((item) => (
                  <Collapse key={item.id} timeout={{ enter: 240, exit: 170 }}>
                    <div className="order-item">
                      <strong className="f-semibold">{item.name}</strong>
                      <small className="f-regular">
                        {item.totalAmount === undefined
                          ? `₱${item.price.toFixed(2)} each`
                          : `${item.quantity} refills · total charge`}
                      </small>
                      <div className="quantity-row">
                        <span className="quantity-control">
                          <button
                            aria-label={`Decrease ${item.name} quantity`}
                            onClick={() => updateQuantity(item.id, -1)}
                          >
                            <RemoveOutlined />
                          </button>
                          <RollingNumber className="f-semibold" value={item.quantity} />
                          <button
                            aria-label={`Increase ${item.name} quantity`}
                            onClick={() => updateQuantity(item.id, 1)}
                          >
                            <AddCircleOutline />
                          </button>
                        </span>
                        <span className="item-total">
                          <b className="f-semibold">
                            ₱
                            {(
                              item.totalAmount ?? item.price * item.quantity
                            ).toFixed(2)}
                          </b>
                          <button
                            aria-label={`Remove ${item.name}`}
                            onClick={() =>
                              setLines((current) =>
                                current.filter((entry) => entry.id !== item.id),
                              )
                            }
                          >
                            <DeleteOutline sx={{ fontSize: 18 }} />
                          </button>
                        </span>
                      </div>
                    </div>
                  </Collapse>
                ))}
              </TransitionGroup>
            </div>

            {hasDelivery && (
              <div className="delivery-note f-regular">
                <LocalShippingOutlined sx={{ fontSize: 16, flexShrink: 0 }} />
                {deliveryNote(products)}
              </div>
            )}

            <div className="customer-field">
              <Autocomplete
                freeSolo
                size="small"
                options={["Walk-in customer", ...customerNames]}
                inputValue={customer}
                onInputChange={(_event, value) => setCustomer(value)}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Customer name (optional)"
                    helperText="Type to find a saved customer, or leave as Walk-in customer."
                  />
                )}
              />
            </div>
          </div>

          <div className="order-footer">
            <div className="total">
              <span className="f-semibold">Total</span>
              <strong className="f-semibold">
                <CountUp value={subtotal} format={pesos} />
              </strong>
            </div>

            <div className="payment">
              <div className="cash-row">
                <div className="cash-label f-medium">
                  <label htmlFor="cash-received">Cash received</label>
                  <TextField
                    id="cash-received"
                    type="number"
                    value={cash ?? ""}
                    placeholder={subtotal.toFixed(2)}
                    onChange={(event) =>
                      setCash(
                        event.target.value === ""
                          ? null
                          : Number(event.target.value),
                      )
                    }
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">₱</InputAdornment>
                        ),
                      },
                    }}
                    sx={{
                      "& .MuiOutlinedInput-root": { height: 56 },

                      "& input": {
                        textAlign: "right",
                        fontSize: 22,
                        fontWeight: 600,
                      },
                    }}
                  />
                </div>
                <div className="change">
                  <span className="f-medium">Change</span>
                  <strong>
                    <CountUp value={change} format={pesos} />
                  </strong>
                </div>
              </div>

              <div className="cash-shortcuts">
                <button
                  className={`f-semibold ${cash === null ? "selected" : ""}`}
                  onClick={() => setCash(null)}
                >
                  Exact
                </button>
                {cashShortcuts.map((amount) => (
                  <button
                    key={amount}
                    className={`f-semibold ${cash === amount ? "selected" : ""}`}
                    onClick={() => setCash(amount)}
                  >
                    ₱{amount.toLocaleString("en-US")}
                  </button>
                ))}
              </div>

              <button
                className="complete-button"
                disabled={!items.length || cashReceived < subtotal || isSubmitting}
                onClick={() => void saveOrder(true)}
              >
                <CheckCircleOutline />{" "}
                {isSubmitting
                  ? "Saving order..."
                  : `Complete order · ₱${subtotal.toFixed(2)}`}
              </button>
              <button
                className="to-be-paid-button"
                disabled={!items.length || isSubmitting}
                onClick={() => void saveOrder(false)}
              >
                To be paid · ₱{subtotal.toFixed(2)}
              </button>
              {submitError && (
                <p role="alert" className="form-error">
                  {submitError}
                </p>
              )}
            </div>
          </div>
          <Fade in={showDone} timeout={{ enter: 0, exit: 160 }} unmountOnExit>
            <div>
              {doneOrder && (
                <OrderDone order={doneOrder} onEnd={() => setShowDone(false)} />
              )}
            </div>
          </Fade>
        </aside>
      </section>
      <Snackbar
        open={completedMessage !== ""}
        autoHideDuration={5000}
        onClose={(_event, reason) => {
          if (reason !== "clickaway") setCompletedMessage("")
        }}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setCompletedMessage("")}
          sx={{ fontSize: 16, fontWeight: 600, alignItems: "center" }}
        >
          {completedMessage}
        </Alert>
      </Snackbar>
    </main>
  )
}
