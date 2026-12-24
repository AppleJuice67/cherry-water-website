import { useEffect, useState, type FormEvent } from "react"

import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  InputAdornment,
  MenuItem,
  Skeleton,
  Snackbar,
  TextField,
  Typography,
} from "@mui/material"

import {
  loadExpenses,
  loadInventory,
  loadProducts,
  loadSettings,
  saveSettings,
  setProductPrices,
} from "../db/service"

import { formatPrice } from "../data/prices"

import type { AppSettings, Product } from "../types"

type Saved = { products: Product[]; settings: AppSettings }

type Choice = { id: string; name: string }

// The items and categories the app uses by itself, and where each choice comes from.

const choices = [
  {
    setting: "containerItemId",
    from: "items",
    label: "Stock item for containers sold",
    help: "Goes down by one for each container sold, with or without water.",
  },
  {
    setting: "waterBillCategoryId",
    from: "categories",
    label: "Water bill category",
    help: "Used in the monthly comparison on the Expenses page.",
  },
  {
    setting: "electricityBillCategoryId",
    from: "categories",
    label: "Electricity bill category",
    help: "Used in the monthly comparison on the Expenses page.",
  },
] as const

const none = "none"

// Change prices, and the choices that rarely change, without leaving the page. An order
// that is being taken stays as it is and uses the new prices.

export default function SettingsDialog({
  open,
  onClose,
  onSaved,
}: {
  open: boolean
  onClose: () => void
  onSaved: (saved: Saved) => void
}) {
  const [hasChanges, setHasChanges] = useState(false)

  const [showSaved, setShowSaved] = useState(false)

  function close() {
    setHasChanges(false)

    onClose()
  }

  return (
    <>
      {/* A tap outside must not throw away prices that were just typed. */}
      <Dialog
        open={open}
        onClose={() => {
          if (!hasChanges) close()
        }}
        fullWidth
        maxWidth="xs"
      >
        <DialogTitle>Prices & settings</DialogTitle>
        <SettingsForm
          onCancel={close}
          onChanged={setHasChanges}
          onSaved={(saved) => {
            onSaved(saved)

            setShowSaved(true)

            close()
          }}
        />
      </Dialog>
      <Snackbar
        open={showSaved}
        autoHideDuration={4000}
        onClose={(_event, reason) => {
          if (reason !== "clickaway") setShowSaved(false)
        }}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          severity="success"
          variant="filled"
          onClose={() => setShowSaved(false)}
          sx={{ fontSize: 16, fontWeight: 600, alignItems: "center" }}
        >
          Saved. New orders use these prices.
        </Alert>
      </Snackbar>
    </>
  )
}

// The form is new each time the window opens, so it always starts from what is saved.

function SettingsForm({
  onCancel,
  onChanged,
  onSaved,
}: {
  onCancel: () => void
  onChanged: (hasChanges: boolean) => void
  onSaved: (saved: Saved) => void
}) {
  const [data, setData] = useState<
    (Saved & { items: Choice[]; categories: Choice[] }) | null
  >(null)

  // What was typed or chosen here and is not saved yet.
  const [typed, setTyped] = useState<Record<string, string>>({})

  const [chosen, setChosen] = useState<Partial<AppSettings>>({})

  const [error, setError] = useState("")

  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    let active = true

    Promise.all([loadProducts(), loadSettings(), loadInventory(), loadExpenses()])

      .then(([products, settings, { items }, { categories }]) => {
        if (active) setData({ products, settings, items, categories })
      })

      .catch((caught: unknown) => {
        if (active) {
          setError(
            caught instanceof Error ? caught.message : "Could not load the settings.",
          )
        }
      })

    return () => {
      active = false
    }
  }, [])

  const changedPrices =
    data?.products.filter(({ id, price }) => id in typed && Number(typed[id]) !== price) ??
    []

  const changedChoices = choices.filter(
    ({ setting }) => setting in chosen && chosen[setting] !== data?.settings[setting],
  )

  const hasChanges = changedPrices.length + changedChoices.length > 0

  useEffect(() => onChanged(hasChanges), [hasChanges, onChanged])

  const isInvalid = (id: string) => id in typed && !(Number(typed[id]) > 0)

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!data) return

    if (changedPrices.some(({ id }) => isInvalid(id))) {
      setError("Enter a price greater than zero for every product.")

      return
    }

    setError("")

    setIsSaving(true)

    try {
      const products = changedPrices.length
        ? await setProductPrices(
            Object.fromEntries(changedPrices.map(({ id }) => [id, Number(typed[id])])),
          )
        : data.products

      const settings = changedChoices.length ? await saveSettings(chosen) : data.settings

      onSaved({ products, settings })
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save the changes.")

      setIsSaving(false)
    }
  }

  return (
    <form className="settings-form" onSubmit={save} noValidate>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {!data &&
          !error &&
          Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} variant="rounded" height={48} />
          ))}

        {data && (
          <>
            <div>
              <Typography sx={{ fontSize: 14, fontWeight: 600 }}>Prices</Typography>
              <Typography sx={{ fontSize: 14, color: "text.secondary" }}>
                Past sales keep the price they were sold at.
              </Typography>
            </div>

            <div>
              {data.products.map((product) => (
                <div className="price-row" key={product.id}>
                  <label htmlFor={`price-${product.id}`}>
                    <strong>{product.name}</strong>
                    <span>{product.description}</span>
                  </label>
                  <TextField
                    id={`price-${product.id}`}
                    size="small"
                    value={
                      typed[product.id] ?? formatPrice(product.price).replace(/[₱,]/g, "")
                    }
                    error={isInvalid(product.id)}
                    onChange={(event) =>
                      setTyped({ ...typed, [product.id]: event.target.value })
                    }
                    onFocus={(event) => event.target.select()}
                    slotProps={{
                      input: {
                        startAdornment: <InputAdornment position="start">₱</InputAdornment>,
                      },
                      htmlInput: { inputMode: "decimal", autoComplete: "off" },
                    }}
                  />
                </div>
              ))}
            </div>

            <Typography sx={{ mt: 1, fontSize: 14, fontWeight: 600 }}>
              Stock and bills
            </Typography>

            {choices.map(({ setting, from, label, help }) => {
              const options = data[from]

              const id = setting in chosen ? chosen[setting] : data.settings[setting]

              // The chosen item or category may have been deleted since.
              const isMissing = id != null && !options.some((option) => option.id === id)

              return (
                <TextField
                  key={setting}
                  select
                  fullWidth
                  size="small"
                  label={label}
                  value={isMissing ? "" : (id ?? none)}
                  error={isMissing}
                  helperText={
                    isMissing ? "The one used before was deleted. Choose another one." : help
                  }
                  onChange={(event) =>
                    setChosen({
                      ...chosen,
                      [setting]: event.target.value === none ? null : event.target.value,
                    })
                  }
                >
                  {options.map((option) => (
                    <MenuItem key={option.id} value={option.id}>
                      {option.name}
                    </MenuItem>
                  ))}
                  <MenuItem value={none}>None</MenuItem>
                </TextField>
              )
            })}
          </>
        )}
      </DialogContent>
      {error && (
        <Alert severity="error" sx={{ mx: 3, mt: 1 }}>
          {error}
        </Alert>
      )}
      <DialogActions sx={{ p: 2 }}>
        <Button onClick={onCancel}>{hasChanges ? "Cancel" : "Close"}</Button>
        <Button type="submit" variant="contained" disabled={!hasChanges || isSaving}>
          Save
        </Button>
      </DialogActions>
    </form>
  )
}
