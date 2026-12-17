import { CircleHelp, ShieldCheck } from 'lucide-react'

export function Topbar() {
  return (
    <header className="topbar">
      <div className="breadcrumb">
        Laboratorio <span>/</span> Inmunología <span>/</span> <b>Organizador de geles</b>
      </div>
      <div className="top-actions">
        <span className="secure-note">
          <ShieldCheck size={15} /> Entorno de trabajo
        </span>
        <button className="icon-button" aria-label="Ayuda" type="button">
          <CircleHelp size={18} />
        </button>
        <span className="profile-avatar small-avatar">IF</span>
      </div>
    </header>
  )
}
