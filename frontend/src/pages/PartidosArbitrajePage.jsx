import IlustracionModulo from '../components/IlustracionModulo'
import { useEffect, useState } from 'react'
import { Link, useOutletContext, useParams } from 'react-router-dom'
import arbitroService from '../services/arbitroService'
import { mensajeError } from '../services/api'
import PartidoCard from '../components/PartidoCard'
import EstadoVista from '../components/EstadoVista'

// Muestra los partidos disponibles para el arbitro
export default function PartidosArbitrajePage() {
  const { comprobarAcceso, liga } = useOutletContext()
  const { ligaId } = useParams()
  const rutaPenales = {
    eliminacion_directa: 'cuadro',
    grupos_eliminacion: 'grupos',
  }[liga?.formato]
  const [partidos, setPartidos] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    let vigente = true
    async function cargar() {
      setCargando(true)
      setError('')
      setPartidos([])
      try {
        const datos = await arbitroService.partidos(ligaId)
        if (vigente) setPartidos(datos)
      } catch (e) {
        if (vigente) {
          if ([401, 403, 404].includes(e.response?.status)) comprobarAcceso()
          setError(mensajeError(e))
        }
      } finally {
        if (vigente) setCargando(false)
      }
    }
    cargar()
    // Al recuperar el foco se vuelve a comprobar la asignacion en Laravel
    const actualizar = () => setRevision((v) => v + 1)
    window.addEventListener('focus', actualizar)
    const intervalo = window.setInterval(actualizar, 30000)
    return () => {
      vigente = false
      window.removeEventListener('focus', actualizar)
      window.clearInterval(intervalo)
    }
  }, [ligaId, revision, comprobarAcceso])
  return (
    <section>
      <div className="titulo-pagina">
        <div className="flex min-w-0 items-center gap-4">
          <IlustracionModulo tipo="arbitraje" />
          <div className="min-w-0">
            <h1>Partidos</h1>
            <p className="texto-suave">
              Consulta el acta y controla los encuentros del campeonato seleccionado.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {rutaPenales && (
            <Link className="boton boton-borde" to={`/mis-arbitrajes/${ligaId}/${rutaPenales}`}>
              Consultar cuadro y penales
            </Link>
          )}
          <button
            className="boton boton-borde"
            disabled={cargando}
            onClick={() => setRevision((v) => v + 1)}
          >
            Actualizar
          </button>
        </div>
      </div>
      <EstadoVista
        cargando={cargando}
        error={error}
        vacio={!partidos.length}
        titulo="Sin partidos programados"
        texto="El organizador todavía no ha registrado encuentros."
        reintentar={() => setRevision((v) => v + 1)}
      />
      {!cargando && !error && (
        <div className="rejilla-tarjetas">
          {partidos.map((p) => (
            <PartidoCard key={p.id + '-' + revision} partido={p} ligaId={ligaId} arbitral />
          ))}
        </div>
      )}
    </section>
  )
}
