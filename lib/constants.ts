import {
  ClipboardList,
  FileUp,
  CircleHelp,
  History,
  Layers3,
  Settings2,
  type LucideIcon,
} from 'lucide-react'
import type { TabId } from '@/lib/types'

export type NavTab = {
  id: TabId
  label: string
  icon: LucideIcon
}

export const NAV_TABS: NavTab[] = [
  { id: 'pdf', label: '1 · Adjuntar PDF', icon: FileUp },
  { id: 'geles', label: '2 · Escanear y geles', icon: Layers3 },
  { id: 'lista', label: '3 · Listado', icon: ClipboardList },
  { id: 'hist', label: 'Historial', icon: History },
  { id: 'ayuda', label: 'Ayuda', icon: CircleHelp },
  { id: 'cfg', label: 'Configuración', icon: Settings2 },
]
