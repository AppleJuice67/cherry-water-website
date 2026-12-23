import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react"

import {
  Alert,
  Button,
  InputAdornment,
  MenuItem,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material"

import FileDownloadOutlined from "@mui/icons-material/FileDownloadOutlined"

import FileUploadOutlined from "@mui/icons-material/FileUploadOutlined"

import SaveAltOutlined from "@mui/icons-material/SaveAltOutlined"

import {
  backupNow,
  canShareBackup,
  describeBackupTime,
  downloadBackupFile,
} from "../components/backupActions"

import { useConfirm } from "../components/ConfirmProvider"

import { Badge, LoadError, LoadingPage, PageHeading, Panel } from "../components/ui"

import { useBackupDue } from "../components/useBackupDue"

import {
  importBackup,
  loadExpenses,
  loadInventory,
  loadProducts,
  loadSampleData,
  loadSettings,
  resetAllData,
  saveSettings,
  setProductPrices,
} from "../db/service"

import { formatPrice } from "../data/prices"

import { useThemeMode, type ThemeMode } from "../theme/ThemeModeProvider"

import type { AppSettings, Product } from "../types"

type Message = { kind: "success" | "error"; text: string } | null

function problem(error: unknown, fallback: string): Message {
  return { kind: "error", text: error instanceof Error ? error.message : fallback }
}

function Result({ message }: { message: Message }) {
  return message && <Alert severity={message.kind}>{message.text}</Alert>
}

// Backups, prices, and the choices that rarely change.

export default function Settings() {
  const [data, setData] = useState<{
    products: Product[]
    settings: AppSettings
    items: { id: string; name: string }[]
    categories: { id: string; name: string }[]
  } | null>(null)

  const [loadProblem, setLoadProblem] = useState("")

  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let active = true

    setLoadProblem("")

    Promise.all([loadProducts(), loadSettings(), loadInventory(), loadExpenses()])

      .then(([products, settings, inventory, expenses]) => {
        if (active) {
          setData({
            products,
            settings,
            items: inventory.items,
            categories: expenses.categories,
          })
        }
      })

      .catch((error: unknown) => {
        if (active) {
          setLoadProblem(error instanceof Error ? error.message : "Could not load the settings.")
        }
      })

    return () => {
      active = false
    }
  }, [attempt])

  if (loadProblem) {
    return <LoadError message={loadProblem} onRetry={() => setAttempt((count) => count + 1)} />
  }

  if (!data) return <LoadingPage />

  return (
    <main className="page-content settings-page">
      <PageHeading title="Settings" note="Backups, prices, and how the app works on this device." />

      <BackupPanel />

      <PricesPanel
        products={data.products}
        onSaved={(products) => setData({ ...data, products })}
      />

      <Panel
        title="Stock and bills"
        note="Choose what the app updates and compares for you."
      >
        <SettingSelect
          setting="containerItemId"
          label="Stock item for containers sold"
          help="Goes down by one for each container sold, with or without water."
          options={data.items}
          settings={data.settings}
          onSaved={(settings) => setData({ ...data, settings })}
        />
        <SettingSelect
          setting="waterBillCategoryId"
          label="Water bill category"
          help="Used in the monthly comparison on the Expenses page."
          options={data.categories}
          settings={data.settings}
          onSaved={(settings) => setData({ ...data, settings })}
        />
        <SettingSelect
          setting="electricityBillCategoryId"
          label="Electricity bill category"
          help="Used in the monthly comparison on the Expenses page."
          options={data.categories}
          settings={data.settings}
          onSaved={(settings) => setData({ ...data, settings })}
        />
      </Panel>

      <AppearancePanel />

      <StartOverPanel />
    </main>
  )
}

// Save a copy of the records, or bring one back.

function BackupPanel() {
  const confirm = useConfirm()

  const { due, lastBackupAt } = useBackupDue()

  const fileInput = useRef<HTMLInputElement>(null)

  const [message, setMessage] = useState<Message>(null)

  async function save(action: () => Promise<unknown>) {
    setMessage(null)

    try {
      const result = await action()

      if (result !== "cancelled") {
        setMessage({
          kind: "success",
          text: result === "shared" ? "Backup shared." : "Backup file downloaded.",
        })
      }
    } catch (error) {
      setMessage(problem(error, "Could not create the backup."))
    }
  }

  async function restore(file: File) {
    if (
      !(await confirm({
        title: "Replace all data?",
        message:
          "Importing replaces all sales, expenses, stock, prices and settings on this device with what is in the file. An older file also brings back its older prices.",
        details: [{ label: "File", value: file.name }],
        confirmLabel: "Import backup",
        tone: "warning",
      }))
    )
      return

    setMessage(null)

    try {
      await importBackup(await file.text())

      reloadSoon()

      setMessage({ kind: "success", text: "Backup imported." })
    } catch (error) {
      setMessage(problem(error, "Could not import that file."))
    }
  }

  return (
    <Panel
      title="Backup"
      note="Your records are saved on this device only. Keep a copy somewhere else, such as Google Drive or email."
    >
      <p className="backup-status">
        <span>
          Last backup: <strong>{describeBackupTime(lastBackupAt)}</strong>
        </span>
        {due && <Badge tone="owed">Backup due</Badge>}
      </p>

      <div className="button-row">
        <Button
          variant="contained"
          startIcon={<SaveAltOutlined />}
          onClick={() => void save(backupNow)}
        >
          Back up now
        </Button>
        {canShareBackup() && (
          <Button
            variant="outlined"
            startIcon={<FileDownloadOutlined />}
            onClick={() => void save(downloadBackupFile)}
          >
            Download file
          </Button>
        )}
        <Button
          variant="outlined"
          startIcon={<FileUploadOutlined />}
          onClick={() => fileInput.current?.click()}
        >
          Import a backup
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          aria-label="Backup file"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0]

            event.target.value = ""

            if (file) void restore(file)
          }}
        />
      </div>

      <Result message={message} />
    </Panel>
  )
}

// Edit the price of every product, then save them together.

function PricesPanel({
  products,
  onSaved,
}: {
  products: Product[]
  onSaved: (products: Product[]) => void
}) {
  // What is typed in each field that differs from the saved price.
  const [typed, setTyped] = useState<Record<string, string>>({})

  const [message, setMessage] = useState<Message>(null)

  const changed = products.filter(
    ({ id, price }) => id in typed && Number(typed[id]) !== price,
  )

  const isInvalid = (id: string) =>
    id in typed && (typed[id].trim() === "" || !(Number(typed[id]) > 0))

  async function savePrices(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    try {
      onSaved(
        await setProductPrices(
          Object.fromEntries(
            changed.map(({ id }) => [id, typed[id].trim() === "" ? Number.NaN : Number(typed[id])]),
          ),
        ),
      )

      setTyped({})

      setMessage({ kind: "success", text: "Prices saved. New orders use them from now on." })
    } catch (error) {
      setMessage(problem(error, "Could not save the prices."))
    }
  }

  return (
    <Panel
      title="Prices"
      note="Used for new orders. Past sales keep the price they were sold at."
    >
      <form className="setting-form" onSubmit={savePrices}>
        {products.map((product) => (
          <div className="setting-row" key={product.id}>
            <label htmlFor={`price-${product.id}`}>
              <strong>{product.name}</strong>
              <span>{product.description}</span>
            </label>
            <TextField
              id={`price-${product.id}`}
              value={typed[product.id] ?? formatPrice(product.price).replace(/[₱,]/g, "")}
              error={isInvalid(product.id)}
              onChange={(event) => {
                setTyped({ ...typed, [product.id]: event.target.value })

                setMessage(null)
              }}
              onFocus={(event) => event.target.select()}
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start">₱</InputAdornment>,
                },
                htmlInput: { inputMode: "decimal", autoComplete: "off" },
              }}
              className="price-field"
            />
          </div>
        ))}

        <div className="button-row">
          <Button type="submit" variant="contained" disabled={changed.length === 0}>
            Save prices
          </Button>
          {changed.length > 0 && (
            <>
              <Button
                variant="text"
                onClick={() => {
                  setTyped({})

                  setMessage(null)
                }}
              >
                Undo changes
              </Button>
              <span className="unsaved-note" role="status">
                {changed.length === 1 ? "1 price" : `${changed.length} prices`} not saved yet
              </span>
            </>
          )}
        </div>
      </form>

      <Result message={message} />
    </Panel>
  )
}

const none = "none"

// One item or category to choose. It is saved as soon as it is chosen.

function SettingSelect({
  setting,
  label,
  help,
  options,
  settings,
  onSaved,
}: {
  setting: keyof AppSettings
  label: string
  help: string
  options: { id: string; name: string }[]
  settings: AppSettings
  onSaved: (settings: AppSettings) => void
}) {
  const [error, setError] = useState("")

  const chosen = settings[setting]

  // The chosen item or category may have been deleted since.
  const missing = chosen !== null && !options.some((option) => option.id === chosen)

  let helpText: ReactNode = help

  if (error) helpText = error
  else if (missing) helpText = "The one used before was deleted. Choose another one."

  return (
    <TextField
      select
      fullWidth
      label={label}
      value={missing ? "" : (chosen ?? none)}
      error={error !== "" || missing}
      helperText={helpText}
      onChange={(event) => {
        const id = event.target.value

        setError("")

        saveSettings({ [setting]: id === none ? null : id })
          .then(onSaved)
          .catch((caught: unknown) =>
            setError(caught instanceof Error ? caught.message : "Could not save this setting."),
          )
      }}
    >
      {options.map((option) => (
        <MenuItem key={option.id} value={option.id}>
          {option.name}
        </MenuItem>
      ))}
      <MenuItem value={none}>None</MenuItem>
    </TextField>
  )
}

function AppearancePanel() {
  const { mode, setMode } = useThemeMode()

  return (
    <Panel title="Appearance" note="Auto follows the light or dark setting of this device.">
      <ToggleButtonGroup
        exclusive
        fullWidth
        value={mode}
        aria-label="Appearance"
        onChange={(_event, value: ThemeMode | null) => {
          if (value) setMode(value)
        }}
      >
        <ToggleButton value="light">Light</ToggleButton>
        <ToggleButton value="dark">Dark</ToggleButton>
        <ToggleButton value="auto">Auto</ToggleButton>
      </ToggleButtonGroup>
    </Panel>
  )
}

// Replace everything with demo records, or erase it.

function StartOverPanel() {
  const confirm = useConfirm()

  const [message, setMessage] = useState<Message>(null)

  async function run(action: () => Promise<void>, success: string) {
    setMessage(null)

    try {
      await action()

      reloadSoon()

      setMessage({ kind: "success", text: success })
    } catch (error) {
      setMessage(problem(error, "Something went wrong."))
    }
  }

  return (
    <Panel
      title="Start over"
      note="Both of these replace every record on this device. Back up first if you want to keep them."
    >
      <div className="button-row">
        <Button
          variant="outlined"
          onClick={async () => {
            if (
              await confirm({
                title: "Load sample data?",
                message:
                  "Made-up records replace everything on this device, including your prices and settings. Back up first if you want to keep your records.",
                confirmLabel: "Load sample data",
                tone: "warning",
              })
            )
              await run(loadSampleData, "Sample data loaded.")
          }}
        >
          Load sample data
        </Button>
        <Button
          variant="outlined"
          color="error"
          onClick={async () => {
            if (
              await confirm({
                title: "Erase all data?",
                message:
                  "This erases all sales, expenses and stock counts, and puts prices and settings back to how the app started. Back up first. It cannot be undone.",
                confirmLabel: "Erase everything",
                tone: "danger",
              })
            )
              await run(resetAllData, "All data erased.")
          }}
        >
          Erase all data
        </Button>
      </div>

      <Result message={message} />
    </Panel>
  )
}

// Every screen has to read the new data, so start the app again.

function reloadSoon() {
  window.setTimeout(() => window.location.reload(), 700)
}
