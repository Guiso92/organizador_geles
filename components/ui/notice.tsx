import { X } from 'lucide-react'

type NoticeProps = {
  message: string
  variant?: 'default' | 'error'
  onDismiss?: () => void
}

export function Notice({ message, variant = 'default', onDismiss }: NoticeProps) {
  return (
    <div className={variant === 'error' ? 'notice error' : 'notice'} role="status">
      <span>{message}</span>
      {onDismiss && (
        <button onClick={onDismiss} aria-label="Cerrar aviso" type="button">
          <X size={15} />
        </button>
      )}
    </div>
  )
}
