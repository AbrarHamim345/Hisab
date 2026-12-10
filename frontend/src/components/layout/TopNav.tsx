import {
  ChartBar,
  ChartPieSlice,
  FolderOpen,
  Plus,
  Trash,
  Wallet,
} from '@phosphor-icons/react'
import type { ConnectionMode, WorkspaceTab } from '../../types/hisab'
import { cn } from '../ui/GlassPrimitives'

interface TopNavProps {
  activeTab: WorkspaceTab
  onTabChange: (tab: WorkspaceTab) => void
  connectionMode: ConnectionMode
  isMutating: boolean
  onRetryConnection: () => void
  onClearAllData: () => void
  onOpenAddEntry: () => void
}

const NAV_ITEMS: Array<{
  id: WorkspaceTab
  label: string
  icon: typeof ChartPieSlice
}> = [
  { id: 'dashboard', label: 'Dashboard', icon: ChartPieSlice },
  { id: 'sources', label: 'Sources & Entries', icon: FolderOpen },
  { id: 'reports', label: 'Reports Center', icon: ChartBar },
]

export function TopNav({
  activeTab,
  onTabChange,
  connectionMode,
  isMutating,
  onRetryConnection,
  onClearAllData,
  onOpenAddEntry,
}: TopNavProps) {
  const isLive = connectionMode === 'api-live'

  return (
    <header className="glass-nav sticky top-0 z-40">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 lg:px-6">
        {/* Brand */}
        <div className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#059669] text-white shadow-sm shadow-emerald-700/20">
            <Wallet size={20} weight="duotone" aria-hidden="true" />
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold tracking-tight text-[#0F172A]">Hisab</span>
            <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#065F46]">
              হিসাব
            </span>
          </div>
        </div>

        {/* Desktop Single-Line Tabs */}
        <nav aria-label="Primary workspace navigation" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={cn(
                  'inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-sm font-semibold transition-all active:scale-[0.98]',
                  active
                    ? 'bg-[#059669] text-white shadow-sm shadow-emerald-700/20'
                    : 'text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]',
                )}
              >
                <Icon size={17} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        {/* Status Pill + Actions */}
        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white/85 px-2.5 py-1 text-xs font-medium text-[#475569] sm:inline-flex">
            <span
              className={cn(
                'h-2 w-2 rounded-full',
                isLive ? 'bg-[#10B981]' : 'bg-[#D97706]',
              )}
              aria-hidden="true"
            />
            <span className="whitespace-nowrap">
              {isLive ? 'Java API Live' : 'Demo Mode (Local)'}
            </span>
            {!isLive && (
              <button
                type="button"
                onClick={onRetryConnection}
                title="Retry Java API connection"
                className="ml-1 rounded-full px-1.5 py-0.5 text-[11px] font-semibold text-[#059669] transition-colors hover:bg-[#ECFDF5]"
              >
                Retry
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  'Clear all sources, sub-categories, and entries? This cannot be undone.',
                )
              ) {
                onClearAllData()
              }
            }}
            disabled={isMutating}
            title="Clear all ledger sources and entries"
            aria-label="Clear all ledger data"
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#E2E8F0] bg-white/90 px-3 text-xs font-semibold text-[#475569] transition-colors hover:border-[#FECDD3] hover:bg-[#FFF1F2] hover:text-[#BE123C] disabled:opacity-50 active:scale-[0.98]"
          >
            <Trash size={15} weight="bold" aria-hidden="true" />
            <span className="hidden lg:inline">Clear All Data</span>
          </button>

          <button
            type="button"
            onClick={onOpenAddEntry}
            className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-[#059669] px-3.5 text-sm font-semibold text-white shadow-sm shadow-emerald-700/20 transition-colors hover:bg-[#047857] active:scale-[0.98]"
          >
            <Plus size={16} weight="bold" aria-hidden="true" />
            <span>Add Entry</span>
          </button>
        </div>
      </div>

      {/* Mobile Navigation Strip */}
      <nav
        aria-label="Mobile workspace navigation"
        className="flex items-center gap-1 overflow-x-auto border-t border-[#E2E8F0]/80 px-4 py-2 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={cn(
                'inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors',
                active
                  ? 'bg-[#059669] text-white'
                  : 'bg-white/70 text-[#475569] hover:bg-[#F1F5F9]',
              )}
            >
              <Icon size={15} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>
    </header>
  )
}
