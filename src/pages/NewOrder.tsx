import { useMemo, useState, type FormEvent } from "react";
import { Button, InputAdornment, TextField } from "@mui/material";
import AddCircleOutline from "@mui/icons-material/AddCircleOutlineOutlined";
import AttachMoneyOutlined from "@mui/icons-material/AttachMoneyOutlined";
import CheckCircleOutline from "@mui/icons-material/CheckCircleOutlineOutlined";
import DeleteOutline from "@mui/icons-material/DeleteOutlined";
import LocalShippingOutlined from "@mui/icons-material/LocalShippingOutlined";
import RemoveOutlined from "@mui/icons-material/RemoveOutlined";
import RestartAltOutlined from "@mui/icons-material/RestartAltOutlined";
import SearchOutlined from "@mui/icons-material/SearchOutlined";
import { products } from "../data/orderData";
import type { OrderItem } from "../types";

export default function NewOrder({
  onCompleteOrder,
}: {
  onCompleteOrder: (items: OrderItem[], customer: string) => Promise<void>;
}) {
  const [items, setItems] = useState<OrderItem[]>([]);
  const [search, setSearch] = useState("");
  const [customAmount, setCustomAmount] = useState("");
  const [customRefills, setCustomRefills] = useState("1");
  const [cash, setCash] = useState(500);
  const [customer, setCustomer] = useState("Walk-in customer");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const subtotal = items.reduce(
    (total, item) => total + (item.totalAmount ?? item.price * item.quantity),
    0,
  );
  const itemCount = items.reduce((total, item) => total + item.quantity, 0);
  const customAmountValue = Number(customAmount);
  const customRefillsValue = Number(customRefills);
  const isCustomAmountValid = customAmount.trim() !== ""
    && Number.isFinite(customAmountValue)
    && customAmountValue > 0;
  const isCustomRefillsValid = customRefills.trim() !== ""
    && Number.isSafeInteger(customRefillsValue)
    && customRefillsValue > 0;
  const filteredProducts = useMemo(
    () => products.filter((product) => product.name.toLowerCase().includes(search.toLowerCase())),
    [search],
  );

  function updateQuantity(id: string, change: number) {
    setItems((current) =>
      current
        .map((item) => (item.id === id ? { ...item, quantity: item.quantity + change } : item))
        .filter((item) => item.quantity > 0),
    );
  }

  function addProduct(product: (typeof products)[number]) {
    setItems((current) => {
      const existing = current.find((item) => item.id === product.id);
      return existing
        ? current.map((item) => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
        : [...current, { id: product.id, name: product.name, price: product.price, quantity: 1 }];
    });
  }

  function addCustomSale(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isCustomAmountValid || !isCustomRefillsValid) return;

    setItems((current) => [
      ...current,
      {
        id: `custom-sale:${crypto.randomUUID()}`,
        name: "Custom sale",
        price: customAmountValue / customRefillsValue,
        quantity: customRefillsValue,
        totalAmount: customAmountValue,
      },
    ]);
    setCustomAmount("");
    setCustomRefills("1");
  }

  // Save the order before navigating away, and keep it visible if the API rejects it.
  async function handleCompleteOrder() {
    setIsSubmitting(true);
    setSubmitError("");

    try {
      await onCompleteOrder(items, customer.trim() || "Walk-in customer");
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Could not save this order.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="page-content order-page">
      <div className="page-heading">
        <div>
          <h1 className="f-regular">New Order</h1>
          <p className="f-regular">Select products, review the order, and collect cash.</p>
        </div>
        <Button
          variant="outlined"
          startIcon={<RestartAltOutlined />}
          sx={{ minHeight: 48 }}
          onClick={() => { setItems([]); setCustomAmount(""); setCustomRefills("1"); setCash(500); setSearch(""); setCustomer("Walk-in customer"); }}
        >
          Reset order
        </Button>
      </div>

      <section className="checkout-layout">
        <div className="catalog">
          <div className="catalog-title">
            <h2 className="f-semibold">Products</h2>
            <span className="f-regular">Tap a product to add it to the order</span>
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
            sx={{
              "& .MuiOutlinedInput-root": { height: 48, borderRadius: 2, backgroundColor: "background.paper" },
              "& input": { fontSize: 14 },
            }}
          />
          <div className="product-grid">
            {filteredProducts.map((product) => {
              const inOrder = items.find((item) => item.id === product.id)?.quantity ?? 0;
              const ProductIcon = product.icon;
              return (
                <button className={`product-card ${inOrder ? "selected" : ""}`} key={product.id} onClick={() => addProduct(product)}>
                  <span className="product-status">
                    <i><ProductIcon sx={{ fontSize: 20 }} /></i>
                    {inOrder ? <em className="f-semibold">{inOrder} in order</em> : <AddCircleOutline sx={{ fontSize: 20 }} />}
                  </span>
                  <span className="product-copy">
                    <strong className="f-semibold">{product.name}</strong>
                    <small className="f-regular">{product.description}</small>
                  </span>
                  <b className="product-price f-semibold">₱{product.price}</b>
                </button>
              );
            })}
            {!search && (
              <form className="product-card custom-sale-card" onSubmit={addCustomSale}>
                <span className="product-status">
                  <i><AttachMoneyOutlined sx={{ fontSize: 20 }} /></i>
                </span>
                <span className="product-copy">
                  <strong className="f-semibold">Custom Sale</strong>
                  <small className="f-regular">Set the total charge and refill count</small>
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
              <p className="f-regular">{items.length} products · {itemCount} items</p>
            </div>
            <button className="text-button f-semibold" onClick={() => setItems([])}>Clear all</button>
          </div>
          <div className="order-items">
            {items.length === 0 && <p className="empty-order f-regular">Select a product to begin this order.</p>}
            {items.map((item) => (
              <div className="order-item" key={item.id}>
                <strong className="f-semibold">{item.name}</strong>
                <small className="f-regular">
                  {item.totalAmount === undefined
                    ? `₱${item.price.toFixed(2)} each`
                    : `${item.quantity} refills · total charge`}
                </small>
                <div className="quantity-row">
                  <span className="quantity-control">
                    <button aria-label={`Decrease ${item.name} quantity`} onClick={() => updateQuantity(item.id, -1)}>
                      <RemoveOutlined />
                    </button>
                    <b className="f-semibold">{item.quantity}</b>
                    <button aria-label={`Increase ${item.name} quantity`} onClick={() => updateQuantity(item.id, 1)}>
                      <AddCircleOutline />
                    </button>
                  </span>
                  <span className="item-total">
                    <b className="f-semibold">
                      ₱{(item.totalAmount ?? item.price * item.quantity).toFixed(2)}
                    </b>
                    <button
                      aria-label={`Remove ${item.name}`}
                      onClick={() => setItems((current) => current.filter((entry) => entry.id !== item.id))}
                    >
                      <DeleteOutline sx={{ fontSize: 18 }} />
                    </button>
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="customer-field">
            <TextField
              fullWidth
              size="small"
              label="Customer name (optional)"
              value={customer}
              onChange={(event) => setCustomer(event.target.value)}
              helperText="Leave as Walk-in customer for an unnamed sale."
            />
          </div>

          <div className="order-summary">
            <p><span className="f-regular">Subtotal</span><strong className="f-medium">₱{subtotal.toFixed(2)}</strong></p>
            <p><span className="f-regular">Delivery charges (additional)</span><strong className="f-medium">₱0.00</strong></p>
            <div className="delivery-note f-regular">
              <LocalShippingOutlined sx={{ fontSize: 16, flexShrink: 0 }} />
              Delivery is included in the ₱35 rate. The ₱15 premium (3 × ₱5) is already in the subtotal.
            </div>
            <div className="total">
              <span className="f-semibold">Total</span>
              <strong className="f-semibold">₱{subtotal.toFixed(2)}</strong>
            </div>
          </div>

          <div className="payment">
            <div className="payment-heading"><h2 className="f-semibold">Payment</h2><span className="f-semibold">CASH ONLY</span></div>
            <div className="cash-label f-medium">
              <label htmlFor="cash-received">Cash received</label>
              <TextField
                id="cash-received"
                type="number"
                value={cash}
                onChange={(event) => setCash(Number(event.target.value))}
                slotProps={{
                  input: {
                    startAdornment: <InputAdornment position="start">₱</InputAdornment>,
                  },
                }}
                sx={{
                  "& .MuiOutlinedInput-root": { height: 56, borderRadius: 2 },
                  "& input": { textAlign: "right", fontSize: 24, fontWeight: 600 },
                }}
              />
            </div>
            <div className="cash-shortcuts">
              <button className="f-semibold" onClick={() => setCash(subtotal)}>Exact</button>
              <button className={`f-semibold ${cash === 500 ? "selected" : ""}`} onClick={() => setCash(500)}>₱500</button>
              <button className="f-semibold" onClick={() => setCash(1000)}>₱1,000</button>
            </div>
            <div className="change">
              <span className="f-medium">Change</span>
              <strong className="f-semibold">₱{Math.max(cash - subtotal, 0).toFixed(2)}</strong>
            </div>
            <button
              className="complete-button f-semibold"
              disabled={!items.length || cash < subtotal || isSubmitting}
              onClick={handleCompleteOrder}
            >
              <CheckCircleOutline /> {isSubmitting ? "Saving order..." : `Complete order · ₱${subtotal.toFixed(2)}`}
            </button>
            {submitError && <p role="alert" className="receipt-note f-regular">{submitError}</p>}
            <p className="receipt-note f-regular">Record cash payment and generate a receipt.</p>
          </div>
        </aside>
      </section>
    </main>
  );
}
