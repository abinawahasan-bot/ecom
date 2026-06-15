import { type ReactNode } from 'react'
import { AlertCircle, CheckCircle2, Info } from 'lucide-react'

type Variant = 'info' | 'success' | 'error' | 'warning'

const TONE: Record<Variant, { bg: string; border: string; text: string; icon: typeof Info }> = {
  info: { bg: 'bg-paper-50', border: 'border-stone-300', text: 'text-ink-700', icon: Info },
  success: { bg: 'bg-sage-50', border: 'border-sage-200', text: 'text-sage-700', icon: CheckCircle2 },
  error: { bg: 'bg-ember-50', border: 'border-ember-200', text: 'text-ember-700', icon: AlertCircle },
  warning: { bg: 'bg-ember-50', border: 'border-ember-200', text: 'text-ember-700', icon: AlertCircle },
}

export interface AlertProps {
  variant?: Variant
  title?: string
  children?: ReactNode
}

export function Alert({ variant = 'info', title, children }: AlertProps) {
  const tone = TONE[variant]
  const Icon = tone.icon
  return (
    <div
      role={variant === 'error' || variant === 'warning' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-sm border ${tone.border} ${tone.bg} ${tone.text} px-4 py-3 text-sm`}
    >
      <Icon className="mt-0.5 h-4 w-4 flex-shrink-0" aria-hidden="true" />
      <div className="flex-1">
        {title ? <p className="font-medium">{title}</p> : null}
        {children ? <div className={title ? 'mt-1' : ''}>{children}</div> : null}
      </div>
    </div>
  )
}
