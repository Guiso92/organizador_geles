import { ChevronDown, FlaskConical } from 'lucide-react'
import { NAV_TABS } from '@/lib/constants'
import type { TabId } from '@/lib/types'

type SidebarProps = {
  activeTab: TabId
  sampleCount: number
  onNavigate: (tab: TabId) => void
}

export function Sidebar({ activeTab, sampleCount, onNavigate }: SidebarProps) {
  return (
    <aside className="sidebar">
      <a className="brand" href="#inicio" aria-label="Core, inicio">
        <span className="brand-mark">
          <FlaskConical size={19} />
        </span>
        <span>
          core
          <small>LAB OPERATIONS</small>
        </span>
      </a>
      <div className="side-label">ESPACIO DE TRABAJO</div>
      <div className="workspace-select">
        <span className="workspace-dot" /> Inmunología <ChevronDown size={15} />
      </div>
      <div className="side-label nav-label">PROCESAMIENTO</div>
      <nav className="side-nav" aria-label="Navegación principal">
        {NAV_TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={activeTab === id ? 'nav-item active' : 'nav-item'}
            onClick={() => onNavigate(id)}
          >
            <Icon size={17} />
            <span className="nav-text">{label}</span>
            {id === 'pdf' && sampleCount > 0 && <span className="nav-count">{sampleCount}</span>}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="side-status">
          <span className="live-dot" /> Sesión de trabajo activa
        </div>
        <div className="lab-profile">
          <span className="profile-avatar">IF</span>
          <span>
            Laboratorio
            <small>Estación local</small>
          </span>
          <ChevronDown size={15} />
        </div>
      </div>
    </aside>
  )
}
