// Prepara datos para las vistas publicas del campeonato
// Detecta un gesto horizontal para cambiar de vista
export function pasoDeslizamiento(dx, dy) {
  if (Math.abs(dx) < 48 || Math.abs(dx) <= Math.abs(dy)) return 0
  return dx < 0 ? 1 : -1
}

// Mezcla los campeonatos sin repetirlos y toma hasta cinco
export function seleccionarCampeonatos(ligas) {
  const disponibles = [...new Map(ligas.map((liga) => [liga.id, liga])).values()]
  if (disponibles.length <= 5) return disponibles

  for (let i = 0; i < 5; i++) {
    const j = i + Math.floor(Math.random() * (disponibles.length - i))
    const elegido = disponibles[j]
    disponibles[j] = disponibles[i]
    disponibles[i] = elegido
  }
  return disponibles.slice(0, 5)
}

export function ultimosResultados(partidos) {
  const fecha = (p) => Date.parse(p.oficializado_at || p.fecha_hora) || 0
  return partidos
    .filter((p) => p.estado === 'finalizado')
    .sort((a, b) => fecha(b) - fecha(a) || b.id - a.id)
    .slice(0, 3)
}
