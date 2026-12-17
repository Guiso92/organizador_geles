import { Eyebrow } from '@/components/ui/eyebrow'

export function PageHeading() {
  const sessionDate = new Intl.DateTimeFormat('es-AR', { dateStyle: 'full' }).format(new Date())

  return (
    <div className="page-heading">
      <div>
        <Eyebrow withDot>PROCESAMIENTO DE MUESTRAS</Eyebrow>
        <h1>Organizador de geles de inmunofijación</h1>
        <p className="intro">
          Subí el PDF, elegí el orden y escaneá los tubos: cada tubo te dice en qué gel y cuadrado va.
        </p>
      </div>
      <div className="run-date">
        <span>SESIÓN ACTUAL</span>
        <b>{sessionDate}</b>
      </div>
    </div>
  )
}
