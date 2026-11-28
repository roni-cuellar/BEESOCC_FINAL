import { useEffect, useState } from 'react'
import { useOutletContext, useParams } from 'react-router-dom'
import EstadoVista from '../components/EstadoVista'
import arbitroService from '../services/arbitroService'
import { mensajeError } from '../services/api'

export default function EquiposArbitrajePage() {
  const { ligaId } = useParams()
  const { comprobarAcceso } = useOutletContext()
  const [resultado, setResultado] = useState(null)
  const [revision, setRevision] = useState(0)

  useEffect(() => {
    let vigente = true
    arbitroService.equipos(ligaId).then(
      (equipos) => {
        if (vigente) setResultado({ equipos })
      },
      (e) => {
        if (!vigente) return
        if ([401, 403, 404].includes(e.response?.status)) comprobarAcceso()
        setResultado({ error: mensajeError(e) })
      },
    )
    return () => {
      vigente = false
    }
  }, [ligaId, revision, comprobarAcceso])

  function reintentar() {
    setResultado(null)
    setRevision((valor) => valor + 1)
  }

  return (
    <section>
      <div className="titulo-pagina">
        <h1>Equipos</h1>
      </div>
      <EstadoVista
        cargando={!resultado}
        error={resultado?.error}
        vacio={!resultado?.equipos?.length}
        titulo="Sin equipos inscritos"
        texto="Los equipos inscritos en este campeonato aparecerán aquí."
        reintentar={reintentar}
      />
      <div className="grid gap-4">
        {resultado?.equipos?.map(({ id, equipo, plantillas }) => (
          <details key={id} className="rounded-2xl border border-borde bg-white shadow-sm">
            <summary className="min-h-12 cursor-pointer rounded-2xl px-5 py-4 text-lg font-semibold break-words text-marca-oscuro hover:bg-green-50">
              {equipo.nombre}
            </summary>
            {plantillas.length ? (
              <ul className="divide-y divide-borde border-t border-borde px-5">
                {plantillas.map(({ id, jugador, dorsal, posicion }) => (
                  <li
                    key={id}
                    className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3"
                  >
                    <strong className="break-words">
                      {jugador.nombre} {jugador.apellido}
                    </strong>
                    <span className="text-sm text-gris">
                      {[dorsal != null ? 'Dorsal ' + dorsal : '', posicion]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="border-t border-borde px-5 py-4 text-sm text-gris">
                Este equipo no tiene jugadores inscritos actualmente.
              </p>
            )}
          </details>
        ))}
      </div>
    </section>
  )
}
