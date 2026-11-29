import { Boton } from '../ui'
import { nombreInscripcion } from '../../utils/grupos'
import TablaPosicionesDeportiva from '../deportivo/TablaPosicionesDeportiva'
import ImagenEntidad from '../ImagenEntidad'

// Muestra la clasificacion de cada grupo
export default function TablasGrupos({
  fase,
  tablas,
  clasificacion,
  vista,
  bloqueado,
  onVista,
  onClasificar,
  publica = false,
  destinoEquipo,
}) {
  const vigente = clasificacion?.clasificacion_vigente
  const equipos = Object.fromEntries(
    (fase.equipos || []).map((fila) => [fila.campeonato_equipo_id, fila.inscripcion?.equipo]),
  )
  const clasificados = new Set(
    vigente ? clasificacion.candidatos.map((fila) => fila.campeonato_equipo_id) : [],
  )
  return (
    <>
      <div className="fila-entre grupos-vista-posiciones">
        <div>
          <h2>Posiciones</h2>
          <p className="nota">
            Los partidos adicionales se resuelven aparte y no suman a esta tabla.
          </p>
        </div>
        <label>
          Vista de posiciones
          <select value={vista} disabled={bloqueado} onChange={(e) => onVista(e.target.value)}>
            <option value="oficial">Resultados oficiales</option>
            <option value="provisional">Posiciones provisionales</option>
          </select>
        </label>
      </div>
      <div className="grupos-tablas grid gap-4">
        {tablas.map((t) => {
          const grupo = fase.grupos.find((g) => g.id === t.grupo_id)
          return (
            <article className="panel" key={t.grupo_id}>
              <header className="fila-entre">
                <h3>{grupo?.codigo ? `Grupo ${grupo.codigo}` : grupo?.nombre || 'Grupo'}</h3>
                <span className="estado">
                  {vista === 'provisional'
                    ? 'Provisional'
                    : t.definitiva
                      ? 'Posiciones definitivas'
                      : 'Oficial · pendiente'}
                </span>
              </header>
              <TablaPosicionesDeportiva
                filas={t.tabla}
                equipos={equipos}
                clasificados={clasificados}
                titulo={'Posiciones ' + (grupo?.codigo || '') + ' · ' + vista}
                destinoEquipo={destinoEquipo}
                adaptable
              />
              {t.pendientes_resolucion.length > 0 && (
                <p className="grupos-alerta">
                  Hay posiciones empatadas pendientes de resolución. Consulta Desempates.
                </p>
              )}
            </article>
          )
        })}
      </div>
      <section className="panel grupos-clasificacion">
        <div>
          <h2>Camino a la eliminación</h2>
          <p className="nota">
            {vigente
              ? 'Clasificación oficial confirmada'
              : clasificacion?.lista_para_clasificar
                ? 'Clasificación pendiente de confirmación'
                : 'Clasificación pendiente de resultados oficiales o desempates'}
          </p>
        </div>
        {clasificacion?.candidatos.length > 0 && (
          <ul className="grupos-lista-clasificados">
            {clasificacion.candidatos.map((c) => {
              const equipo = equipos[c.campeonato_equipo_id]
              const nombre = nombreInscripcion(fase, [], c.campeonato_equipo_id)
              const grupo = fase.grupos.find((g) => g.id === c.origen_grupo_id)
              return (
                <li
                  key={`${c.origen_grupo_id}:${c.origen_puesto}`}
                  data-oficial={vigente || undefined}
                >
                  <ImagenEntidad ruta={equipo?.escudo} nombre={nombre} decorativa />
                  <div className="min-w-0 break-words">
                    <strong>{nombre}</strong>
                    <p>
                      {grupo?.codigo ? `Grupo ${grupo.codigo}` : grupo?.nombre || 'Grupo'} · puesto{' '}
                      {c.origen_puesto}
                    </p>
                    <span
                      className={vigente ? 'estado estado-finalizado' : 'estado estado-programado'}
                    >
                      {vigente ? 'Clasificado oficial' : 'Candidato sin confirmar'}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
        {!publica && onClasificar && !vigente && (
          <Boton
            disabled={bloqueado || !clasificacion?.lista_para_clasificar}
            onClick={onClasificar}
          >
            Confirmar clasificación oficial
          </Boton>
        )}
      </section>
    </>
  )
}
