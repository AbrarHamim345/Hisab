import { useEffect, type ReactNode } from 'react'
import { TrendDown, TrendUp, Equals, X } from '@phosphor-icons/react'
import type { CarryForwardStatus } from '../../types/hisab'

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ')
}

export function GlassCard({
  children,
  className,
  variant = 'default',
}: {
  children: ReactNode
  className?: string
  variant?: 'default' | 'ash'
}) {
  return (
    <section
      className={cn(
        variant === 'ash' ? 'glass-panel-ash' : 'glass-panel',
        'rounded-3xl p-5 sm:p-6',
        className,
      )}
    >
      {children}
    </section>
  )
}

export function CarryForwardBadge({
  status,
  className,
}: {
  status: CarryForwardStatus
  className?: string
}) {
  if (status === 'SURPLUS') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#065F46]',
          className,
        )}
      >
        <TrendUp size={14} weight="bold" aria-hidden="true" />
        <span>উদ্বৃত্ত · Surplus</span>
      </span>
    )
  }

  if (status === 'DEFICIT') {
    return (
      <span
        className={cn(
          'inline-flex items-center gap-1.5 rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-3 py-1 text-xs font-semibold text-[#BE123C]',
          className,
        )}
      >
        <TrendDown size={14} weight="bold" aria-hidden="true" />
        <span>ঘাটতি · Deficit</span>
      </span>
    )
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border border-[#CBD5E1] bg-[#F1F5F9] px-3 py-1 text-xs font-semibold text-[#475569]',
        className,
      )}
    >
      <Equals size={14} weight="bold" aria-hidden="true" />
      <span>সমান · Balanced</span>
    </span>
  )
}

export function ModalDialog({
  isOpen,
  title,
  subtitle,
  onClose,
  children,
}: {
  isOpen: boolean
  title: string
  subtitle?: string
  onClose: () => void
  children: ReactNode
}) {
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="hisab-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="glass-panel w-full max-w-lg rounded-3xl p-6 shadow-2xl">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="hisab-modal-title" className="text-lg font-semibold text-[#0F172A]">
              {title}
            </h2>
            {subtitle && <p className="mt-1 text-sm text-[#475569]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#475569] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] active:scale-[0.98]"
          >
            <X size={18} weight="bold" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading Hisab ledger">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-panel h-72 animate-pulse rounded-3xl lg:col-span-8" />
        <div className="glass-panel h-72 animate-pulse rounded-3xl lg:col-span-4" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((slot) => (
          <div key={slot} className="glass-panel h-32 animate-pulse rounded-3xl" />
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="glass-panel h-80 animate-pulse rounded-3xl lg:col-span-7" />
        <div className="glass-panel h-80 animate-pulse rounded-3xl lg:col-span-5" />
      </div>
    </div>
  )
}
