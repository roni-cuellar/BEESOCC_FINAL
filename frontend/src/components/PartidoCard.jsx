import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import partidoService from '../services/partidoService'
import { esResultadoOficial } from '../utils/correcciones'
import ImagenEntidad from './ImagenEntidad'
import ResultadoOficial from './ResultadoOficial'

// Presenta los equipos, el horario y el resultado del partido
function EquipoPartido({ equipo, pendiente }) {
  const nombre = equipo?.nombre || pendiente
  return (
    <div className="partido-equipo">
      <ImagenEntidad ruta={equipo?.escudo} nombre={nombre} decorativa />
      <strong>{nombre}</strong>
    </div>
  )
}

function DetallesPublicos({ partido }) {
  return (
    <details className="partido-detalles">
      <summary className="boton boton-borde">Ver detalles</summary>
      <ResultadoOficial partido={partido} />
      {partido.tipo_resultado === 'administrativo' && partido.marcador_deportivo && (
        <p className="nota">
          Marcador deportivo conservado: {partido.marcador_deportivo.local} –{' '}
          {partido.marcador_deportivo.visitante}
        </p>
      )}
      {partido.tipo_partido === 'desempate' && (
        <p className="etiqueta">Partido adicional de desempate</p>
      )}
      {(partido.fecha_hora || partido.lugar) && (
        <p className="texto-suave">
          {[
            partido.fecha_hora &&
              new Date(partido.fecha_hora).toLocaleString('es-CO', {
                dateStyle: 'medium',
                timeStyle: 'short',
              }),
            partido.lugar,
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
      )}
    </details>
  )
}

function PartidoCard({
  partido,
  ligaId,
  publica = false,
  arbitral = false,
  marcador,
  equipos,
  etiqueta,
}) {
  const [consulta, setConsulta] = useState(null)
  const { id, estado, updated_at } = partido
  const consultar = !publica && marcador === undefined && estado !== 'programado'
  useEffect(() => {
    if (!consultar) return
    let vigente = true
    partidoService.marcador(id).then(
      (datos) => {
        if (vigente) setConsulta({ id, estado, updated_at, datos })
      },
      () => {
        if (vigente) setConsulta(null)
      },
    )
    return () => {
      vigente = false
    }
  }, [consultar, id, estado, updated_at])

  const local = partido.participantes?.find((p) => p.rol === 'local')
  const visitante = partido.participantes?.find((p) => p.rol === 'visitante')
  const consultado =
    consulta?.id === id && consulta.estado === estado && consulta.updated_at === updated_at
      ? consulta.datos
      : null
  const datos = marcador === undefined ? consultado : marcador
  const golesLocal = datos?.local?.goles ?? local?.goles
  const golesVisitante = datos?.visitante?.goles ?? visitante?.goles
  const hayMarcador =
    estado !== 'programado' &&
    (estado !== 'cancelado' ||
      esResultadoOficial(partido) ||
      golesLocal > 0 ||
      golesVisitante > 0) &&
    golesLocal != null &&
    golesVisitante != null

  return (
    <article className="panel partido-card">
      <div className="fila-entre">
        <span className="etiqueta">
          {[partido.jornada == null ? null : 'Jornada ' + partido.jornada, etiqueta]
            .filter(Boolean)
            .join(' · ') || 'Partido'}
        </span>
        <span className={'estado estado-' + estado}>{estado.replaceAll('_', ' ')}</span>
      </div>
      <div className="partido-equipos">
        <EquipoPartido
          equipo={
            local?.equipo ?? local?.campeonato_equipo?.equipo ?? equipos?.local ?? datos?.local
          }
          pendiente="Local por confirmar"
        />
        <span
          className="partido-marcador"
          aria-label={hayMarcador ? `Marcador ${golesLocal} a ${golesVisitante}` : 'Sin marcador'}
        >
          {hayMarcador ? `${golesLocal} – ${golesVisitante}` : '–'}
        </span>
        <EquipoPartido
          equipo={
            visitante?.equipo ??
            visitante?.campeonato_equipo?.equipo ??
            equipos?.visitante ??
            datos?.visitante
          }
          pendiente="Visitante por confirmar"
        />
      </div>
      {publica ? (
        <DetallesPublicos
          partido={{
            ...partido,
            marcador_deportivo: partido.marcador_deportivo ?? datos?.marcador_deportivo,
          }}
        />
      ) : (
        <Link
          className={`boton ${arbitral ? 'boton-verde' : 'boton-borde'} partido-accion`}
          to={(arbitral ? '/mis-arbitrajes/' : '/ligas/') + ligaId + '/partidos/' + id}
        >
          {arbitral ? 'CONTROLAR PARTIDO' : 'Ver partido'}
        </Link>
      )}
    </article>
  )
}
export default PartidoCard
