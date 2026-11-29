import { useCallback, useId, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import useConsultaPublica from '../../hooks/useConsultaPublica'
import publicoService from '../../services/publicoService'
import { pasoDeslizamiento, ultimosResultados } from '../../utils/espectador'
import EstadoVista from '../EstadoVista'
import ImagenEntidad from '../ImagenEntidad'
import PartidoCard from '../PartidoCard'
import { Boton, Tarjeta } from '../ui'

// Permite recorrer los rankings del campeonato
function mejoresPosiciones(tabla) {
  return tabla
    .filter((fila) => fila.PJ > 0 && fila.posicion >= 1 && fila.posicion <= 3)
    .sort((a, b) => a.posicion - b.posicion)
    .slice(0, 3)
}

function podiosGrupos(fases) {
  return fases
    .flatMap((fase) =>
      (fase.tablas_oficiales || []).map(({ grupo_id, tabla }) => ({
        id: grupo_id,
        nombre: fase.grupos.find((grupo) => grupo.id === grupo_id)?.nombre,
        equipos: mejoresPosiciones(tabla).map((fila) => ({
          ...fila,
          equipo_id: fase.equipos.find(
            (equipo) => equipo.campeonato_equipo_id === fila.campeonato_equipo_id,
          )?.inscripcion.equipo.id,
        })),
      })),
    )
    .filter(({ equipos }) => equipos.length)
}

const secciones = ['Goleadores', 'Asistencias', 'Primeros en clasificación', 'Últimos resultados']

function Puestos({ jugadores, fotos, etiquetas, unidad, destino }) {
  const primero = jugadores[0]
  if (!primero) return <p className="text-sm text-gris">Todavía no hay registros.</p>
  const segundo = jugadores.find((fila) => String(fila.jugador_id) !== String(primero.jugador_id))
  return (
    <ul className="grid list-none gap-3">
      {(segundo ? [primero, segundo] : [primero]).map((jugador, i) => {
        const nombre = [jugador.nombre, jugador.apellido].filter(Boolean).join(' ')
        const iniciales = [jugador.nombre, jugador.apellido]
          .map((parte) => parte?.trim().charAt(0) || '')
          .join('')
          .toUpperCase()
        return (
          <li key={jugador.jugador_id}>
            <Link
              to={destino}
              className={`salon-ranking ${i === 0 ? 'salon-lider' : 'salon-segundo'}`}
            >
              <ImagenEntidad
                ruta={fotos.get(String(jugador.jugador_id))}
                nombre={nombre}
                iniciales={iniciales}
                decorativa
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold">
                  {i === 0 && <span aria-hidden="true">♛ </span>}
                  {etiquetas[i]}
                </p>
                <h4 className="mt-1 font-titulo font-bold [overflow-wrap:anywhere]">{nombre}</h4>
              </div>
              <p className="text-center leading-tight">
                <strong className="block font-titulo text-2xl tabular-nums sm:text-4xl">
                  {jugador.total}
                </strong>
                <span className="text-xs">{unidad}</span>
              </p>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}

function Podios({ podios, escudos, consulta }) {
  return (
    <>
      <EstadoVista {...consulta} />
      {!consulta.cargando &&
        !consulta.error &&
        (podios.length ? (
          <div
            className="max-h-[28rem] space-y-4 overflow-y-auto overscroll-y-contain pr-1"
            tabIndex={podios.length > 1 ? 0 : undefined}
            role={podios.length > 1 ? 'region' : undefined}
            aria-label={podios.length > 1 ? 'Podios por grupo' : undefined}
          >
            {podios.map(({ id, nombre, equipos }) => (
              <div key={id}>
                {nombre && <h4 className="mb-2 font-semibold">{nombre}</h4>}
                <ul className="grid list-none gap-2">
                  {equipos.map((equipo) => (
                    <li
                      key={equipo.equipo_id ?? equipo.campeonato_equipo_id}
                      className={`flex min-w-0 items-center gap-2 rounded-xl border p-2.5 sm:gap-3 ${equipo.posicion === 1 ? 'border-green-200 bg-green-50 text-marca-oscuro' : 'border-borde bg-white'}`}
                    >
                      <strong
                        className="w-6 shrink-0 text-center tabular-nums"
                        aria-label={`Puesto ${equipo.posicion}`}
                      >
                        {equipo.posicion}
                      </strong>
                      <ImagenEntidad
                        ruta={escudos.get(String(equipo.equipo_id))}
                        nombre={equipo.nombre}
                        decorativa
                      />
                      <div className="min-w-0 flex-1 break-words">
                        {equipo.equipo_id != null ? (
                          <Link className="enlace-texto" to={`equipos/${equipo.equipo_id}`}>
                            {equipo.nombre}
                          </Link>
                        ) : (
                          equipo.nombre
                        )}
                      </div>
                      <strong className="shrink-0 text-right text-sm">{equipo.PTS} puntos</strong>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gris">Aún no hay posiciones aplicables con resultados.</p>
        ))}
    </>
  )
}

export function SalonFamaContenido({
  ligaId,
  consultas,
  identidades,
  podios,
  partidos,
  consultaPartidos,
}) {
  const [activa, setActiva] = useState(0)
  const gesto = useRef(null)
  const id = useId()
  const fotos = new Map(identidades?.jugadores?.map((fila) => [String(fila.jugador_id), fila.foto]))
  const escudos = new Map(identidades?.equipos?.map((fila) => [String(fila.id), fila.escudo]))
  const mover = (paso) =>
    setActiva((actual) => (actual + paso + secciones.length) % secciones.length)

  function navegarTeclado(evento) {
    if (evento.altKey || evento.ctrlKey || evento.metaKey) return
    if (evento.key !== 'ArrowLeft' && evento.key !== 'ArrowRight') return
    evento.preventDefault()
    evento.currentTarget.focus({ preventScroll: true })
    mover(evento.key === 'ArrowRight' ? 1 : -1)
  }

  const rankings = [
    {
      tipo: 'goleadores',
      consulta: consultas.goles,
      etiquetas: ['Máximo goleador', 'Segundo goleador'],
      unidad: 'goles',
    },
    {
      tipo: 'asistencias',
      consulta: consultas.asistencias,
      etiquetas: ['Máximo asistidor', 'Segundo asistidor'],
      unidad: 'asistencias',
    },
  ]
  return (
    <section aria-labelledby={id} aria-roledescription="carrusel">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 id={id} className="font-titulo text-2xl font-bold">
          Salón de la fama
        </h2>
        <div className="flex flex-wrap gap-2">
          <Boton variante="secundario" onClick={() => mover(-1)}>
            ← Anterior
          </Boton>
          <Boton variante="secundario" onClick={() => mover(1)}>
            Siguiente →
          </Boton>
        </div>
      </div>
      <div
        className="salon-visor"
        tabIndex={0}
        role="group"
        aria-label="Diapositivas del Salón de la Fama"
        onKeyDown={navegarTeclado}
        onTouchStart={(e) => {
          const dedo = e.touches.length === 1 ? e.touches[0] : null
          gesto.current = dedo ? { x: dedo.clientX, y: dedo.clientY } : null
        }}
        onTouchCancel={() => {
          gesto.current = null
        }}
        onTouchEnd={(e) => {
          const inicio = gesto.current
          gesto.current = null
          const dedo = e.changedTouches[0]
          if (!inicio || !dedo || e.touches.length) return
          const paso = pasoDeslizamiento(dedo.clientX - inicio.x, dedo.clientY - inicio.y)
          if (paso) mover(paso)
        }}
      >
        {secciones.map((titulo, i) => {
          const ranking = rankings[i]
          return (
            <div
              key={titulo}
              id={`${id}-diapositiva-${i}`}
              role="group"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${secciones.length}: ${titulo}`}
              hidden={i !== activa}
              className="salon-diapositiva"
            >
              <Tarjeta as="article" className="border-t-4 border-t-marca">
                <h3 className="mb-4 font-titulo text-xl font-bold">{titulo}</h3>
                {ranking ? (
                  <>
                    <EstadoVista {...ranking.consulta} />
                    {ranking.consulta.datos && (
                      <Puestos
                        jugadores={ranking.consulta.datos.resultados}
                        fotos={fotos}
                        etiquetas={ranking.etiquetas}
                        unidad={ranking.unidad}
                        destino={`/campeonatos/${ligaId}/estadisticas?tipo=${ranking.tipo}`}
                      />
                    )}
                  </>
                ) : i === 2 ? (
                  <Podios podios={podios} escudos={escudos} consulta={consultas.tabla} />
                ) : (
                  <>
                    <EstadoVista {...consultaPartidos} />
                    {partidos &&
                      (partidos.length ? (
                        <div className="grid gap-3 lg:grid-cols-2">
                          {partidos.map((partido) => (
                            <PartidoCard key={partido.id} partido={partido} publica />
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-gris">Todavía no hay partidos finalizados.</p>
                      ))}
                  </>
                )}
              </Tarjeta>
            </div>
          )
        })}
      </div>
      <p className="sr-only" role="status">
        {activa + 1} de {secciones.length} · {secciones[activa]}
      </p>
      <div
        className="mt-2 flex flex-wrap justify-center gap-1"
        role="group"
        aria-label="Elegir diapositiva"
      >
        {secciones.map((titulo, i) => (
          <button
            key={titulo}
            type="button"
            className="grid size-11 place-items-center rounded-lg focus-visible:outline-2 focus-visible:outline-marca"
            aria-label={titulo}
            aria-current={i === activa ? 'true' : undefined}
            aria-controls={`${id}-diapositiva-${i}`}
            onClick={() => setActiva(i)}
          >
            <span
              className={`h-2.5 rounded-full ${i === activa ? 'w-6 bg-marca-oscuro' : 'w-2.5 bg-gray-400'}`}
            />
          </button>
        ))}
      </div>
    </section>
  )
}

export default function SalonFama({ liga, deporte, consultaPartidos }) {
  const consultarGoles = useCallback(
    () => publicoService.estadisticas(liga.id, 'goleadores'),
    [liga.id],
  )
  const consultarAsistencias = useCallback(
    () => publicoService.estadisticas(liga.id, 'asistencias'),
    [liga.id],
  )
  const general = liga.formato === 'todos_contra_todos'
  const consultarTabla = useCallback(
    () => (general ? publicoService.tabla(liga.id) : Promise.resolve(null)),
    [general, liga.id],
  )
  const consultarIdentidades = useCallback(() => publicoService.identidades(liga.id), [liga.id])
  const identidades = useConsultaPublica(consultarIdentidades)
  const goles = useConsultaPublica(consultarGoles)
  const asistencias = useConsultaPublica(consultarAsistencias)
  const tabla = useConsultaPublica(consultarTabla)
  const equipos = general ? mejoresPosiciones(tabla.datos?.tabla || []) : []
  const podios = general
    ? equipos.length
      ? [{ id: 'general', equipos }]
      : []
    : podiosGrupos(deporte.fases)

  return (
    <SalonFamaContenido
      key={liga.id}
      ligaId={liga.id}
      identidades={identidades.datos}
      consultas={{ goles, asistencias, tabla }}
      podios={podios}
      partidos={
        consultaPartidos.datos ? ultimosResultados(consultaPartidos.datos.partidos) : undefined
      }
      consultaPartidos={consultaPartidos}
    />
  )
}
