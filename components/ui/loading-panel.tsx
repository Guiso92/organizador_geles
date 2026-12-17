type LoadingPanelProps = {
  children: React.ReactNode
}

export function LoadingPanel({ children }: LoadingPanelProps) {
  return <div className="loading-panel">{children}</div>
}
