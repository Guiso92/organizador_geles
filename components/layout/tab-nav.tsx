import { NAV_TABS } from '@/lib/constants'
import type { TabId } from '@/lib/types'

type TabNavProps = {
  activeTab: TabId
  onChange: (tab: TabId) => void
}

export function TabNav({ activeTab, onChange }: TabNavProps) {
  return (
    <div className="tabs" role="tablist" aria-label="Secciones del organizador">
      {NAV_TABS.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          type="button"
          role="tab"
          aria-selected={activeTab === id}
          onClick={() => onChange(id)}
        >
          <Icon size={16} />
          {label}
        </button>
      ))}
    </div>
  )
}
