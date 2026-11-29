import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, useParams } from 'react-router-dom'
import arbitroService from '../services/arbitroService'
import { mensajeError } from '../services/api'
import EstadoVista from './EstadoVista'
import HeaderDashboard from './HeaderDashboard'
import Sidebar from './Sidebar'

// Organiza la navegacion del arbitro dentro del campeonato
export default function ArbitrajeLayout() {
  const { ligaId } = useParams()
  const [abierta, setAbierta] = useState(false)
  const [acceso, setAcceso] = useState(null)
  const [revision, setRevision] = useState(0)
  const cerrar = useCallback(() => setAbierta(false), [])
  const comprobarAcceso = useCallback(() => setRevision((valor) => valor + 1), [])

  useEffect(() => {
    let vigente = true
    let consultando = false
    async function comprobar() {
      if (consultando) return
      consultando = true
      try {
        const asignaciones = await arbitroService.misArbitrajes()
        if (!vigente) return
        const liga = asignaciones.find((a) => String(a.campeonato.id) === ligaId)?.campeonato
        setAcceso({
          ligaId,
          liga,
          aviso: liga ? '' : 'Tu asignación arbitral a este campeonato no está vigente.',
        })
      } catch (e) {
        if (vigente) {
          if ([401, 403].includes(e.response?.status)) {
            setAcceso({ ligaId, aviso: mensajeError(e) })
          } else {
            setAcceso((anterior) =>
              anterior?.ligaId === ligaId && anterior.liga
                ? anterior
                : { ligaId, error: mensajeError(e) },
            )
          }
        }
      } finally {
        consultando = false
      }
    }
    comprobar()
    window.addEventListener('focus', comprobar)
    const intervalo = window.setInterval(comprobar, 30000)
    return () => {
      vigente = false
      window.removeEventListener('focus', comprobar)
      window.clearInterval(intervalo)
    }
  }, [ligaId, revision])

  const actual = acceso?.ligaId === ligaId ? acceso : null
  if (actual?.aviso) {
    return <Navigate to="/mis-arbitrajes" replace state={{ avisoArbitral: actual.aviso }} />
  }

  return (
    <div className="min-h-dvh bg-[#f5f7f6] lg:pl-64">
      <a className="saltar-contenido" href="#contenido-dashboard">
        Saltar al contenido
      </a>
      <Sidebar ligaId={ligaId} abierta={abierta} onCerrar={cerrar} arbitral />
      <div className="min-w-0" inert={abierta || undefined}>
        <HeaderDashboard
          liga={actual?.liga}
          abierta={abierta}
          onMenu={() => setAbierta(!abierta)}
          arbitral
        />
        <main
          className="dashboard-main mx-auto w-full max-w-[1450px] px-4 py-7 sm:px-6 lg:px-8 lg:py-9"
          id="contenido-dashboard"
          tabIndex={-1}
        >
          {actual?.liga ? (
            <Outlet key={ligaId} context={{ comprobarAcceso, liga: actual.liga }} />
          ) : (
            <EstadoVista cargando={!actual} error={actual?.error} reintentar={comprobarAcceso} />
          )}
        </main>
      </div>
    </div>
  )
}
