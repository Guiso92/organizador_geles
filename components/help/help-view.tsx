export function HelpView() {
  return (
    <section className="content-card help-card">
      <h2>Cómo se usa (manual del operador)</h2>
      <ol>
        <li>
          <b>Subí el PDF</b> del LIS («Listado de trabajo por sección/paciente») en{' '}
          <b>1 · Adjuntar PDF</b>. Revisá cuántos pacientes leyó. No se guardan nombres: solo ingreso,
          prácticas y edad.
        </li>
        <li>
          <b>Elegí cómo ordenar los geles</b> (en la solapa 1): como viene en el listado, por fecha de
          promesa, por nº de ingreso o como se escanean. Sin elegir, no se arman. La PRIORIDAD va
          siempre primero.
        </li>
        <li>
          <b>Escaneá cada tubo</b> en <b>2 · Escanear y geles</b> (1 + ingreso + 662 suero / 037-030
          orina). Te dice gel, posición (1-2-3 es la fila de abajo) y calles.
        </li>
        <li>
          <b>Solo se corren geles llenos</b>, sin calles vacías. Sueros en un gel; orina + LCR en otro.
        </li>
        <li>
          <b>Para corregir</b> tocá el ingreso en el gel: Descartar, Eliminar y reorganizar, Dar
          prioridad o editar el renglón.
        </li>
        <li>
          <b>Tubo suelto:</b> escanealo en «Ubicar tubo».
        </li>
        <li>
          <b>Filtros</b> (solapa 1): por números de ingreso, una fecha de promesa, un rango o solo
          prioridad.
        </li>
        <li>
          <b>Liberar la corrida:</b> cuando el gel realmente se largó, tocá «✓ Marcar gel como
          corrido» y confirmá. Recién ahí sus muestras pasan al Historial.
        </li>
        <li>
          <b>Repeticiones:</b> si escaneás un tubo que ya se corrió, avisa la fecha y el gel. Podés
          elegir los antisueros de la repetición.
        </li>
        <li>
          <b>Imprimí las hojas de carga</b> y las de validación. Al terminar, copiá el listado si lo
          necesitás y vaciá la lista.
        </li>
        <li>
          <b>Sin red:</b> instalá la app en el navegador (Agregar a la pantalla de inicio / Instalar
          aplicación). Después de abrirla una vez online, podés usarla offline. Los datos duran solo
          mientras la pestaña o la app siga abierta; al cerrarla se borra todo.
        </li>
      </ol>
    </section>
  )
}
