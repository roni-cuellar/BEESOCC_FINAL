import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import arbitroService from '../services/arbitroService'
import { mensajeError } from '../services/api'
import { Boton } from '../components/ui'
import EncabezadoPagina from '../components/layout/EncabezadoPagina'
import Aviso from '../components/Aviso'
import EstadoVista from '../components/EstadoVista'

// Muestra los campeonatos asignados al arbitro
export function ListaArbitrajes({ asignaciones }) {
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {asignaciones.map((a) => (
        <Link
          key={a.id}
          className="grid gap-3 rounded-2xl border border-borde border-l-4 border-l-marca bg-white p-5 text-marca-oscuro shadow-sm transition-colors hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-marca"
          to={'/mis-arbitrajes/' + a.campeonato.id + '/partidos'}
        >
          <h2 className="font-titulo text-xl font-bold break-words">{a.campeonato.nombre}</h2>
          <p className="text-sm text-gris">Temporada {a.campeonato.temporada}</p>
          <span className={'estado justify-self-start estado-' + a.campeonato.estado}>
            {a.campeonato.estado.replaceAll('_', ' ')}
          </span>
          <span className="mt-1 font-semibold">Abrir partidos →</span>
        </Link>
      ))}
    </div>
  )
}
export default function MisArbitrajesPage() {
  const { state } = useLocation()
  const [asignaciones, setAsignaciones] = useState([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [intento, setIntento] = useState(0)
  useEffect(() => {
    let vigente = true

    arbitroService
      .misArbitrajes()
      .then((datos) => {
        if (vigente) setAsignaciones(datos)
      })
      .catch((e) => {
        if (vigente) setError(mensajeError(e))
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })
    const refrescar = () => {
      setCargando(true)
      setError('')
      setIntento((v) => v + 1)
    }
    window.addEventListener('focus', refrescar)
    const intervalo = window.setInterval(refrescar, 30000)
    return () => {
      vigente = false
      window.removeEventListener('focus', refrescar)
      window.clearInterval(intervalo)
    }
  }, [intento])
  function actualizar() {
    setCargando(true)
    setError('')
    setIntento((v) => v + 1)
  }
  return (
    <section className="mx-auto max-w-7xl px-5 py-8 sm:px-8 lg:py-12">
      <EncabezadoPagina
        ilustracion="arbitraje"
        titulo="Mis arbitrajes"
        descripcion="Campeonatos donde tienes una autorización arbitral vigente."
        acciones={
          <Boton variante="secundario" disabled={cargando} onClick={actualizar}>
            Actualizar
          </Boton>
        }
      />
      <Aviso error={state?.avisoArbitral} />
      <EstadoVista
        cargando={cargando}
        error={error}
        vacio={!asignaciones.length}
        titulo="Sin arbitrajes vigentes"
        texto="Cuando un propietario te asigne a su campeonato, aparecerá aquí."
        reintentar={actualizar}
      />
      {!cargando && !error && <ListaArbitrajes asignaciones={asignaciones} />}
    </section>
  )
}
