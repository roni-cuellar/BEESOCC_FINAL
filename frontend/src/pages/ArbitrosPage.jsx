import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import arbitroService from '../services/arbitroService'
import { mensajeError } from '../services/api'
import { Boton, Campo, Tarjeta } from '../components/ui'
import EncabezadoPagina from '../components/layout/EncabezadoPagina'
import EstadoVista from '../components/EstadoVista'
import Aviso from '../components/Aviso'
import Modal from '../components/Modal'

// Gestiona la asignacion de arbitros y muestra su historial
function estaActiva(asignacion, ahora) {
  return (
    asignacion?.fecha_fin == null &&
    Boolean(asignacion?.fecha_inicio) &&
    Date.parse(asignacion.fecha_inicio) <= ahora
  )
}

function EstadoAsignacion({ activa }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${activa ? 'bg-green-100 text-marca-oscuro' : 'bg-gray-100 text-gris'}`}
    >
      {activa ? 'Activo' : 'Inactivo'}
    </span>
  )
}

function TarjetaUsuario({ nombre, children }) {
  const iniciales = nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-3 rounded-xl border border-borde bg-white p-3">
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-full bg-green-100 text-sm font-bold text-marca-oscuro uppercase"
      >
        {iniciales}
      </span>
      <strong className="min-w-0 flex-1 break-words text-marca-oscuro">{nombre}</strong>
      {children}
    </div>
  )
}

export function ArbitroActivo({ asignacion, ahora }) {
  return estaActiva(asignacion, ahora) ? (
    <TarjetaUsuario nombre={asignacion.usuario.name}>
      <EstadoAsignacion activa />
    </TarjetaUsuario>
  ) : (
    <p className="text-sm text-gris">Sin árbitro asignado</p>
  )
}

export function HistorialArbitros({ asignaciones, ahora }) {
  return (
    <Tarjeta>
      <h2 className="mb-4 font-titulo text-xl font-bold">Historial de asignaciones</h2>
      {!asignaciones.length && <p className="text-sm text-gris">Todavía no hay asignaciones.</p>}
      <ul className="divide-y divide-borde">
        {asignaciones.map((a) => (
          <li key={a.id} className="flex items-start justify-between gap-3 py-3 text-sm">
            <div className="min-w-0 break-words">
              <p className="font-semibold text-marca-oscuro">{a.usuario.name}</p>
              <p className="text-gris">Autorizó: {a.autorizador.name}</p>
            </div>
            <EstadoAsignacion activa={estaActiva(a, ahora)} />
          </li>
        ))}
      </ul>
    </Tarjeta>
  )
}

export default function ArbitrosPage() {
  const { ligaId } = useParams()
  return <GestionArbitros key={ligaId} ligaId={ligaId} />
}

function GestionArbitros({ ligaId }) {
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [intento, setIntento] = useState(0)
  const [email, setEmail] = useState('')
  const [usuario, setUsuario] = useState(null)
  const [buscando, setBuscando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [accion, setAccion] = useState(null)
  const [errorAccion, setErrorAccion] = useState('')
  const [guardando, setGuardando] = useState(false)
  useEffect(() => {
    let vigente = true

    Promise.all([arbitroService.vigente(ligaId), arbitroService.historial(ligaId)])
      .then(([actual, historial]) => {
        if (vigente) setDatos({ vigente: actual, historial, ahora: Date.now() })
      })
      .catch((e) => {
        if (vigente) setErrorCarga(mensajeError(e))
      })
      .finally(() => {
        if (vigente) setCargando(false)
      })
    return () => {
      vigente = false
    }
  }, [ligaId, intento])
  function actualizar() {
    setCargando(true)
    setErrorCarga('')
    setUsuario(null)
    setEmail('')
    setMotivo('')
    setAccion(null)
    setIntento((v) => v + 1)
  }
  async function buscar(e) {
    e.preventDefault()
    if (buscando) return
    setBuscando(true)
    setError('')
    setMensaje('')
    setUsuario(null)
    try {
      const encontrado = await arbitroService.buscarUsuario(ligaId, email.trim())
      setUsuario(encontrado)
      if (!encontrado) setError('No se encontró una cuenta con ese correo.')
    } catch (e) {
      setError(mensajeError(e))
    } finally {
      setBuscando(false)
    }
  }
  async function guardar(tipo) {
    if (guardando) return
    setGuardando(true)
    setError('')
    setMensaje('')
    try {
      const resultado =
        tipo === 'revocar'
          ? await arbitroService.revocar(ligaId, motivo.trim())
          : tipo === 'reemplazar'
            ? await arbitroService.reemplazar(ligaId, usuario.id, motivo.trim())
            : await arbitroService.asignar(ligaId, usuario.id)
      setMensaje(resultado.message)
      actualizar()
    } finally {
      setGuardando(false)
    }
  }
  function abrirAccion(tipo) {
    setMotivo('')
    setErrorAccion('')
    setAccion(tipo)
  }
  const bloqueado = guardando || buscando
  const yaAsignado = usuario != null && usuario.id === datos?.vigente?.usuario_id
  const tituloAccion = accion === 'revocar' ? 'Revocar autorización' : 'Reemplazar árbitro'
  return (
    <>
      <EncabezadoPagina ilustracion="arbitraje" titulo="Árbitros" />
      <Aviso exito={mensaje} error={error} />
      <EstadoVista cargando={cargando} error={errorCarga} reintentar={actualizar} />
      {!cargando && !errorCarga && (
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <Tarjeta>
            <h2 className="mb-4 font-titulo text-xl font-bold">Árbitro activo</h2>
            <ArbitroActivo asignacion={datos.vigente} ahora={datos.ahora} />
            {datos.vigente && (
              <Boton
                className="mt-3"
                variante="peligro"
                disabled={bloqueado}
                onClick={() => abrirAccion('revocar')}
              >
                Revocar autorización
              </Boton>
            )}
            <form
              onSubmit={buscar}
              className="mt-5 grid gap-3 border-t border-borde pt-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
            >
              <Campo
                etiqueta="Correo exacto del usuario registrado"
                type="email"
                required
                maxLength={255}
                value={email}
                disabled={bloqueado}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setUsuario(null)
                  setError('')
                }}
              />
              <Boton type="submit" variante="secundario" disabled={bloqueado}>
                {buscando ? 'Buscando…' : 'Buscar usuario'}
              </Boton>
            </form>
            {usuario && (
              <div className="mt-3" role="status">
                <TarjetaUsuario nombre={usuario.name}>
                  <span className="text-sm text-gris">
                    {yaAsignado ? 'Ya está asignado' : 'Cuenta encontrada y seleccionada'}
                  </span>
                </TarjetaUsuario>
              </div>
            )}
            {usuario && !yaAsignado && (
              <Boton
                className="mt-3"
                disabled={bloqueado}
                onClick={() => {
                  if (datos.vigente) abrirAccion('reemplazar')
                  else guardar('asignar').catch((e) => setError(mensajeError(e)))
                }}
              >
                {datos.vigente ? 'Reemplazar árbitro' : 'Asignar árbitro'}
              </Boton>
            )}
          </Tarjeta>
          <HistorialArbitros asignaciones={datos.historial} ahora={datos.ahora} />
        </div>
      )}
      {accion && (
        <Modal titulo={tituloAccion} bloqueado={guardando} onCerrar={() => setAccion(null)}>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (!motivo.trim()) return
              setErrorAccion('')
              guardar(accion).catch((e) => setErrorAccion(mensajeError(e)))
            }}
          >
            <p className="text-sm text-gris">
              {accion === 'revocar'
                ? 'El árbitro perderá su autorización. Su historial se conservará.'
                : `Se retirará la autorización actual y se asignará a ${usuario.name}.`}
            </p>
            <Campo
              as="textarea"
              etiqueta={accion === 'revocar' ? 'Motivo de revocación' : 'Motivo del reemplazo'}
              required
              rows={3}
              maxLength={1000}
              value={motivo}
              disabled={guardando}
              onChange={(e) => setMotivo(e.target.value)}
            />
            <Aviso error={errorAccion} />
            <div className="flex flex-wrap justify-end gap-2 border-t border-borde pt-4">
              <Boton variante="secundario" disabled={guardando} onClick={() => setAccion(null)}>
                Cancelar
              </Boton>
              <Boton type="submit" disabled={guardando || !motivo.trim()}>
                {guardando ? 'Procesando…' : 'Confirmar'}
              </Boton>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
