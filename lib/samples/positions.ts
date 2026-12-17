export function posOf(col: number, row: number) {
  return row * 3 + col + 1
}

export function rowName(pos: number) {
  return ['abajo', 'al medio', 'arriba'][Math.ceil(pos / 3) - 1]
}

export function colNum(pos: number) {
  return ((pos - 1) % 3) + 1
}

export function formatCell(pos: number) {
  return `fila de ${rowName(pos)}, columna ${colNum(pos)}`.replace('de al medio', 'del medio')
}

export function gridStyle(pos: number) {
  return {
    gridRow: 4 - Math.ceil(pos / 3),
    gridColumn: colNum(pos),
  }
}
