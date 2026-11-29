import { useEffect, useRef, useState } from 'react'
import { useOutletContext, useParams } from 'react-router-dom'
import EstadoVista from '../components/EstadoVista'
import EquipoCard from '../components/EquipoCard'
import { TarjetasJugadores } from './FichasPublicasPage'
import arbitroService from '../services/arbitroService'
import { mensajeError } from '../services/api'

// Muestra los equipos y las plantillas que puede consultar el arbitro
export default function EquiposArbitrajePage() {
  const { ligaId } = useParams()
  const { comprobarAcceso } = useOutletContext()
  const [resultado, setResultado] = useState(null)
  const [revision, setRevision] = useState(0)
  const [seleccion, setSeleccion] = useState(null)
  const encabezadoPlantilla = useRef(null)
  const botonPlantilla = useRef(null)
  const equipoSeleccionado = resultado?.equipos?.find((inscripcion) => inscripcion.id === seleccion)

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

  useEffect(() => {
    encabezadoPlantilla.current?.focus()
  }, [equipoSeleccionado])

  function reintentar() {
    setResultado(null)
    setSeleccion(null)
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
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {resultado?.equipos?.map((inscripcion) => (
          <EquipoCard
            key={inscripcion.id}
            inscripcion={inscripcion}
            plantillaVisible={seleccion === inscripcion.id}
            onVerJugadores={(id, boton) => {
              botonPlantilla.current = boton
              setSeleccion(id)
            }}
          />
        ))}
      </div>
      {equipoSeleccionado && (
        <section className="mt-8" aria-labelledby="plantilla-arbitral">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2
              id="plantilla-arbitral"
              className="font-titulo text-2xl font-bold break-words text-marca-oscuro"
              ref={encabezadoPlantilla}
              tabIndex={-1}
            >
              Jugadores de {equipoSeleccionado.equipo.nombre}
            </h2>
            <button
              type="button"
              className="boton boton-borde"
              onClick={() => {
                setSeleccion(null)
                botonPlantilla.current?.focus()
              }}
            >
              Ocultar jugadores
            </button>
          </div>
          {equipoSeleccionado.plantillas.length ? (
            <TarjetasJugadores plantilla={equipoSeleccionado.plantillas} soloLectura />
          ) : (
            <p className="panel text-gris">Este equipo no tiene jugadores inscritos actualmente.</p>
          )}
        </section>
      )}
    </section>
  )
}
