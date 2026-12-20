export const backdropClass =
  'fixed inset-0 z-40 bg-overlay backdrop-blur-xs transition-opacity duration-150 data-starting-style:opacity-0 data-ending-style:opacity-0'

export const dialogPopupClass =
  'relative flex w-full flex-col overflow-hidden rounded-dialog border border-border-strong/70 bg-surface text-fg shadow-dialog outline-none transition duration-150 ease-out data-starting-style:translate-y-1 data-starting-style:opacity-0 data-ending-style:opacity-0'

export const dialogHeaderClass = 'shrink-0 px-6 pt-5 pb-4'

export const dialogTitleClass = 'text-dialog font-semibold tracking-tight text-fg'

export const dialogDescriptionClass = 'mt-1 text-caption leading-5 text-fg-muted'

export const dialogBodyClass = 'min-h-0 flex-1 overflow-y-auto px-6 py-5'

export const dialogFooterClass =
  'flex shrink-0 flex-wrap justify-end gap-2.5 border-t border-divider bg-surface-muted/50 px-6 py-3.5 [&>button]:h-9 [&>button]:min-w-0 [&>button]:rounded-lg [&>button]:px-3.5 [&>button]:text-caption [&>button]:shadow-none [&>button[data-variant=primary]]:bg-primary [&>button[data-variant=primary]]:bg-none [&>button[data-variant=primary]]:shadow-none'

export const popupPanelClass =
  'origin-(--transform-origin) rounded-xl border border-border bg-surface text-fg shadow-popover outline-none transition duration-150 ease-out data-starting-style:scale-95 data-starting-style:opacity-0 data-ending-style:scale-95 data-ending-style:opacity-0'

export const menuItemClass =
  'flex cursor-default items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-fg outline-none select-none data-highlighted:bg-surface-muted data-disabled:pointer-events-none data-disabled:opacity-50'

export const inputBaseClass =
  'h-10 w-full min-w-0 rounded-control border border-input-border bg-input text-sm text-fg outline-none transition-colors placeholder:text-fg-subtle hover:border-border-strong disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-fg-muted aria-invalid:border-danger'

export const controlTriggerClass =
  'flex h-10 w-full items-center justify-between gap-2 rounded-control border border-input-border bg-input px-3.5 text-sm text-table-fg transition-colors select-none hover:border-border-strong data-disabled:cursor-not-allowed data-disabled:bg-surface-muted data-disabled:text-fg-muted'
