import type { LucideIcon } from 'lucide-react'

type EmptyStateProps = {
  icon: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
  footer?: React.ReactNode
}

export function EmptyState({ icon: Icon, title, description, action, footer }: EmptyStateProps) {
  return (
    <section className="empty-state">
      <div className="empty-icon">
        <Icon size={22} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
      {footer && <div className="empty-foot">{footer}</div>}
    </section>
  )
}
