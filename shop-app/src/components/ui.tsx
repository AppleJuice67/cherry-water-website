import type { FormEvent, ReactNode } from "react"

import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Skeleton,
} from "@mui/material"

import type { SvgIconComponent } from "@mui/icons-material"

import type { SalesRecord } from "../types"

// The shared parts of every screen. Buttons, tables and chips are MUI components
// styled in theme.ts; everything else is here and in index.css.
//
// Colour rules: cyan is only for the main action and the current selection. Green
// means paid (or fine), amber means owed (or needs attention), red means void or delete.

export function PageHeading({
  title,
  note,
  children,
}: {
  title: string
  note?: string
  // Buttons and filters on the right.
  children?: ReactNode
}) {
  return (
    <div className="page-heading">
      <div>
        <h1>{title}</h1>
        {note && <p>{note}</p>}
      </div>
      {children && <div className="page-actions">{children}</div>}
    </div>
  )
}

// One number with a label above it and a short explanation below.

export function MetricCard({
  label,
  value,
  note,
  icon: Icon,
  dark = false,
  children,
}: {
  label: string
  value: ReactNode
  note: string
  icon?: SvgIconComponent
  dark?: boolean
  children?: ReactNode
}) {
  return (
    <article className={`metric-card ${dark ? "dark" : ""}`}>
      <div>
        <span className="f-medium">{label}</span>
        {Icon && <Icon sx={{ fontSize: 18 }} />}
      </div>
      <strong className="f-semibold">{value}</strong>
      <small>{note}</small>
      {children}
    </article>
  )
}

// A titled card. Use "flush" when the content is a table that touches the edges.

export function Panel({
  title,
  note,
  actions,
  flush = false,
  children,
}: {
  title: string
  note?: ReactNode
  actions?: ReactNode
  flush?: boolean
  children: ReactNode
}) {
  return (
    <section className="panel">
      <div className="panel-head">
        <div>
          <h2>{title}</h2>
          {note && <p>{note}</p>}
        </div>
        {actions}
      </div>
      <div className={flush ? undefined : "panel-body"}>{children}</div>
    </section>
  )
}

type BadgeTone = "paid" | "owed" | "void" | "neutral"

export function Badge({ tone, children }: { tone: BadgeTone; children: ReactNode }) {
  return <span className={`badge ${tone}`}>{children}</span>
}

const statusTones: Record<SalesRecord["status"], BadgeTone> = {
  Paid: "paid",
  Unpaid: "owed",
  Voided: "void",
  Refunded: "neutral",
}

export function StatusBadge({ status }: { status: SalesRecord["status"] }) {
  return <Badge tone={statusTones[status]}>{status}</Badge>
}

// A small form in a dialog, with its error message above the buttons.

export function FormDialog({
  open,
  title,
  submitLabel,
  error,
  onSubmit,
  onClose,
  children,
}: {
  open: boolean
  title: string
  submitLabel: string
  error: string
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
  children: ReactNode
}) {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={onSubmit}>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent
          sx={{ display: "flex", flexDirection: "column", gap: 2, pt: "8px !important" }}
        >
          {children}
          {error && (
            <p className="field-error" role="alert">
              {error}
            </p>
          )}
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button variant="text" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="contained">
            {submitLabel}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}

// Grey placeholders while a page loads its data.

export function LoadingPage() {
  return (
    <main className="page-content" role="status" aria-label="Loading">
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton key={index} variant="rounded" height={48} />
      ))}
    </main>
  )
}

export function LoadError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <main className="page-content">
      <p role="alert">{message}</p>
      <Button variant="outlined" onClick={onRetry} sx={{ alignSelf: "flex-start" }}>
        Try again
      </Button>
    </main>
  )
}
