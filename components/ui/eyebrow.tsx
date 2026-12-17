type EyebrowProps = {
  children: React.ReactNode
  withDot?: boolean
}

export function Eyebrow({ children, withDot = false }: EyebrowProps) {
  return (
    <div className="eyebrow">
      {withDot && <span className="eyebrow-dot" />}
      {children}
    </div>
  )
}
