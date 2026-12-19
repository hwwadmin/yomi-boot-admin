export const backdropClass =
  'fixed inset-0 z-40 bg-black/40 transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0'

export const popupPanelClass =
  'origin-(--transform-origin) rounded-xl border border-border bg-surface text-fg shadow-popover outline-none transition duration-150 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0'

export const menuItemClass =
  'flex cursor-default items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-fg outline-none select-none data-highlighted:bg-surface-muted data-disabled:pointer-events-none data-disabled:opacity-50'

export const inputBaseClass =
  'h-10 w-full rounded-xl border border-border bg-surface text-sm text-fg shadow-xs outline-none transition-colors placeholder:text-fg-subtle hover:border-border-strong disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-fg-muted aria-invalid:border-danger'

export const controlTriggerClass =
  'flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border bg-surface px-3.5 text-sm text-fg shadow-xs transition-colors select-none hover:border-border-strong data-popup-open:border-primary-text data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-muted'
