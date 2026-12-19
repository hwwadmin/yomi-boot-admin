import type { ColumnDef } from '@tanstack/react-table'
import { ChevronDown, Info, Pencil, Plus, Search, Settings, Trash2, UserRound } from 'lucide-react'
import { useState } from 'react'

import { useConfirm } from '@/components/admin/confirm-provider'
import { DataTable } from '@/components/admin/data-table'
import { FormField } from '@/components/admin/form-field'
import { PageHeader } from '@/components/admin/page-header'
import { Avatar } from '@/components/ui/avatar'
import { Badge, StatusDot, type Tone } from '@/components/ui/badge'
import { Button, IconButton } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DateTimeRangePicker } from '@/components/ui/date-range-picker'
import { Dialog } from '@/components/ui/dialog'
import { Drawer } from '@/components/ui/drawer'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { EmptyState } from '@/components/ui/empty-state'
import { Input, Textarea } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { RadioGroup, RadioOption } from '@/components/ui/radio-group'
import { Select } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Tooltip } from '@/components/ui/tooltip'
import { toast } from '@/lib/toast'
import { todayRange } from '@/lib/datetime'

const swatches = [
  { label: 'bg', className: 'bg-bg' },
  { label: 'surface', className: 'bg-surface' },
  { label: 'surface-muted', className: 'bg-surface-muted' },
  { label: 'border', className: 'bg-border' },
  { label: 'fg', className: 'bg-fg' },
  { label: 'fg-muted', className: 'bg-fg-muted' },
  { label: 'primary', className: 'bg-primary' },
  { label: 'primary-soft', className: 'bg-primary-soft' },
  { label: 'success', className: 'bg-success' },
  { label: 'success-text', className: 'bg-success-text' },
  { label: 'success-soft', className: 'bg-success-soft' },
  { label: 'warning', className: 'bg-warning' },
  { label: 'warning-soft', className: 'bg-warning-soft' },
  { label: 'danger', className: 'bg-danger' },
  { label: 'danger-soft', className: 'bg-danger-soft' },
  { label: 'info', className: 'bg-info' },
  { label: 'info-soft', className: 'bg-info-soft' },
  { label: 'accent', className: 'bg-accent' },
  { label: 'accent-soft', className: 'bg-accent-soft' },
]

const badgeTones: Tone[] = ['neutral', 'primary', 'accent', 'success', 'warning', 'danger', 'info']

interface DemoRow {
  id: string
  name: string
  code: string
  status: 'ENABLED' | 'DISABLED'
}

const demoRows: DemoRow[] = [
  { id: '1', name: 'System user', code: 'system:user', status: 'ENABLED' },
  { id: '2', name: 'Role', code: 'system:role', status: 'ENABLED' },
  { id: '3', name: 'Permission', code: 'system:permission', status: 'ENABLED' },
  { id: '4', name: 'Audit log', code: 'system:audit-log', status: 'DISABLED' },
]

const demoColumns: ColumnDef<DemoRow>[] = [
  {
    id: 'name',
    header: 'Name',
    meta: { minWidth: 180 },
    cell: ({ row }) => <span className="font-medium text-fg">{row.original.name}</span>,
  },
  {
    id: 'code',
    header: 'Code',
    meta: { minWidth: 180, cellClassName: 'font-mono text-xs text-fg-muted' },
    cell: ({ row }) => row.original.code,
  },
  {
    id: 'status',
    header: 'Status',
    meta: { width: 110, align: 'center' },
    cell: ({ row }) => (
      <StatusDot tone={row.original.status === 'ENABLED' ? 'success' : 'neutral'}>
        {row.original.status === 'ENABLED' ? 'Enabled' : 'Disabled'}
      </StatusDot>
    ),
  },
  {
    id: 'actions',
    header: 'Actions',
    meta: { width: 96, align: 'right' },
    cell: () => (
      <Tooltip content="Edit">
        <IconButton
          aria-label="Edit"
          size="icon-sm"
          className="text-primary-text hover:bg-primary-soft hover:text-primary-text"
        >
          <Pencil className="size-4" aria-hidden="true" />
        </IconButton>
      </Tooltip>
    ),
  },
]

export function DesignPage() {
  const confirm = useConfirm()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [inputValue, setInputValue] = useState('')
  const [selectValue, setSelectValue] = useState('ENABLED')
  const [checkboxValue, setCheckboxValue] = useState(true)
  const [radioValue, setRadioValue] = useState('MENU')
  const [switchValue, setSwitchValue] = useState(true)
  const [tabValue, setTabValue] = useState('overview')
  const [range, setRange] = useState<[Date, Date]>(() => todayRange())
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  async function handleConfirm() {
    const confirmed = await confirm({
      title: 'Delete permission',
      message: 'This action cannot be undone. The permission will be removed from all groups.',
      confirmText: 'Delete',
      tone: 'danger',
    })
    if (confirmed) toast.success('Confirmed')
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 md:px-8 md:py-10">
      <PageHeader title="Yomi Admin Design System" />

      <div className="flex flex-col gap-6">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="text-sm font-semibold text-fg">Colors</h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {swatches.map((swatch) => (
              <div key={swatch.label} className="flex flex-col gap-1.5">
                <div className={`h-12 rounded-lg border border-border ${swatch.className}`} />
                <span className="font-mono text-xs text-fg-muted">{swatch.label}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="text-sm font-semibold text-fg">Typography</h2>
          <div className="mt-4 flex flex-col gap-2">
            <p className="text-xl font-semibold tracking-tight text-fg">
              Page title / 24px semibold
            </p>
            <p className="text-base font-semibold text-fg">Section title / 16px semibold</p>
            <p className="text-sm text-fg">Body text / 14px regular</p>
            <p className="text-sm text-fg-muted">Secondary text / 14px muted</p>
            <p className="text-xs text-fg-subtle">Caption text / 12px subtle</p>
            <p className="font-mono text-xs text-fg-muted">system:permission:create</p>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="text-sm font-semibold text-fg">Buttons</h2>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button variant="primary">
              <Plus className="size-4" aria-hidden="true" />
              Primary
            </Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">
              <Trash2 className="size-4" aria-hidden="true" />
              Danger
            </Button>
            <Button variant="danger-ghost">Danger ghost</Button>
            <Button variant="link">Link</Button>
            <Button variant="primary" loading>
              Loading
            </Button>
            <Button variant="secondary" disabled>
              Disabled
            </Button>
            <Button variant="primary" size="sm">
              Small
            </Button>
            <Button variant="primary" size="lg">
              Large
            </Button>
            <IconButton aria-label="Settings">
              <Settings className="size-4" aria-hidden="true" />
            </IconButton>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="text-sm font-semibold text-fg">Form controls</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <FormField label="Search" htmlFor="design-search">
              <Input
                id="design-search"
                clearable
                leadingIcon={<Search className="size-4" aria-hidden="true" />}
                placeholder="Search pages"
                value={inputValue}
                onChange={(event) => setInputValue(event.target.value)}
                onClear={() => setInputValue('')}
              />
            </FormField>
            <FormField
              label="Invalid field"
              htmlFor="design-invalid"
              error="This field is required."
            >
              <Input id="design-invalid" invalid placeholder="Invalid state" />
            </FormField>
            <FormField label="Password" htmlFor="design-password">
              <PasswordInput id="design-password" placeholder="Enter password" />
            </FormField>
            <FormField label="Select" htmlFor="design-select">
              <Select
                aria-label="Status"
                id="design-select"
                value={selectValue}
                onValueChange={setSelectValue}
                options={[
                  { value: 'ENABLED', label: 'Enabled' },
                  { value: 'DISABLED', label: 'Disabled' },
                ]}
              />
            </FormField>
            <FormField label="Textarea" htmlFor="design-textarea" className="sm:col-span-2">
              <Textarea id="design-textarea" rows={3} placeholder="Write a remark" />
            </FormField>
            <FormField label="Date range">
              <DateTimeRangePicker value={range} onChange={setRange} />
            </FormField>
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-5">
                <Checkbox checked={checkboxValue} onCheckedChange={setCheckboxValue}>
                  Checkbox
                </Checkbox>
                <Checkbox checked={false} onCheckedChange={() => undefined} disabled>
                  Disabled
                </Checkbox>
              </div>
              <div className="flex flex-wrap items-center gap-5">
                <RadioGroup value={radioValue} onValueChange={setRadioValue}>
                  <RadioOption value="MENU" label="Menu" />
                  <RadioOption value="API" label="API" />
                </RadioGroup>
                <Switch
                  checked={switchValue}
                  onCheckedChange={setSwitchValue}
                  aria-label="Toggle"
                />
                <Switch
                  checked={false}
                  pending
                  onCheckedChange={() => undefined}
                  aria-label="Pending toggle"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="text-sm font-semibold text-fg">Badges, status, avatars, skeleton</h2>
          <div className="mt-4 flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {badgeTones.map((tone) => (
                <Badge key={tone} tone={tone}>
                  {tone}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <StatusDot tone="success">Enabled</StatusDot>
              <StatusDot tone="neutral">Disabled</StatusDot>
              <StatusDot tone="danger">Failed</StatusDot>
            </div>
            <div className="flex items-center gap-3">
              <Avatar name="Admin" size="sm" />
              <Avatar name="Yomi" size="md" />
              <Avatar name="User" size="lg" />
            </div>
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-64" />
              <Skeleton className="h-4 w-40" />
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="text-sm font-semibold text-fg">Tabs, tooltip, dropdown</h2>
          <div className="mt-4 flex flex-col gap-4">
            <Tabs value={tabValue} onValueChange={setTabValue}>
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="activity">Activity</TabsTrigger>
                <TabsTrigger value="settings">Settings</TabsTrigger>
              </TabsList>
              <TabsContent value="overview">
                <p className="text-sm text-fg-muted">Overview panel content.</p>
              </TabsContent>
              <TabsContent value="activity">
                <p className="text-sm text-fg-muted">Activity panel content.</p>
              </TabsContent>
              <TabsContent value="settings">
                <p className="text-sm text-fg-muted">Settings panel content.</p>
              </TabsContent>
            </Tabs>
            <div className="flex flex-wrap items-center gap-2">
              <Tooltip content="Tooltip content">
                <IconButton aria-label="More information">
                  <Info className="size-4" aria-hidden="true" />
                </IconButton>
              </Tooltip>
              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-4 text-sm text-fg shadow-xs transition-colors hover:bg-surface-muted">
                  Actions
                  <ChevronDown className="size-4 text-fg-subtle" aria-hidden="true" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  <DropdownMenuItem icon={<UserRound className="size-4" />}>Edit</DropdownMenuItem>
                  <DropdownMenuItem icon={<Info className="size-4" />}>Details</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem icon={<Trash2 className="size-4" />} destructive>
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Button variant="secondary" onClick={() => setDialogOpen(true)}>
                Open dialog
              </Button>
              <Button variant="secondary" onClick={() => setDrawerOpen(true)}>
                Open drawer
              </Button>
              <Button variant="secondary" onClick={() => void handleConfirm()}>
                Open alert dialog
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => toast.success('Saved successfully')}
              >
                Success toast
              </Button>
              <Button variant="secondary" size="sm" onClick={() => toast.error('Request failed')}>
                Error toast
              </Button>
              <Button variant="secondary" size="sm" onClick={() => toast.info('Information')}>
                Info toast
              </Button>
              <Button variant="secondary" size="sm" onClick={() => toast.warning('Warning')}>
                Warning toast
              </Button>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
          <h2 className="text-sm font-semibold text-fg">Table and empty state</h2>
          <div className="mt-4 flex flex-col gap-4">
            <DataTable
              columns={demoColumns}
              data={demoRows}
              getRowId={(row) => row.id}
              className="border-0 p-0 shadow-none"
              pagination={{
                total: 42,
                page,
                pageSize,
                onPageChange: setPage,
                onPageSizeChange: (next) => {
                  setPageSize(next)
                  setPage(1)
                },
              }}
            />
            <div className="rounded-2xl border border-border">
              <EmptyState
                title="No data yet"
                description="Records will appear here once they are created."
              />
            </div>
          </div>
        </section>
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Edit parameter"
        description="Changes take effect immediately after saving."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setDialogOpen(false)}>
              Save
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <FormField label="Name" htmlFor="design-dialog-name" required>
            <Input id="design-dialog-name" defaultValue="Auto cancel days" />
          </FormField>
          <FormField label="Value" htmlFor="design-dialog-value">
            <Input id="design-dialog-value" defaultValue="7" />
          </FormField>
        </div>
      </Dialog>

      <Drawer
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        title="Assign permissions"
        description="Choose permissions included in this group."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setDrawerOpen(false)}>
              Save
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2 rounded-lg border border-border p-1.5">
          <Checkbox checked onCheckedChange={() => undefined} className="px-2 py-2">
            <span className="text-sm">User list</span>
          </Checkbox>
          <Checkbox checked={false} onCheckedChange={() => undefined} className="px-2 py-2">
            <span className="text-sm">User create</span>
          </Checkbox>
        </div>
      </Drawer>
    </div>
  )
}
