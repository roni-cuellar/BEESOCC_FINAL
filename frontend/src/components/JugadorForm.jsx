import { useRef, useState } from 'react'
import Aviso from './Aviso'
import ImagenCatalogoForm from './ImagenCatalogoForm'
import { mensajeError } from '../services/api'
// Recoge los datos y la foto del jugador
function JugadorForm({ jugador, onGuardar, onCancelar }) {
  const [hoy] = useState(() => new Date().toLocaleDateString('en-CA'))
  const [datos, setDatos] = useState({
    nombre: jugador?.nombre || '',
    apellido: jugador?.apellido || '',
    fecha_nacimiento: jugador?.fecha_nacimiento?.slice(0, 10) || '',
    foto: null,
  })
  const enviando = useRef(false)
  const [eliminar, setEliminar] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  function cambiar(e) {
    setDatos({ ...datos, [e.target.name]: e.target.value })
  }
  async function guardar(e) {
    e.preventDefault()
    if (enviando.current) return
    enviando.current = true
    setGuardando(true)
    setError('')
    try {
      await onGuardar({
        ...datos,
        nombre: datos.nombre.trim(),
        apellido: datos.apellido.trim(),
        eliminar_imagen: eliminar,
      })
    } catch (e) {
      setError(mensajeError(e))
      setGuardando(false)
      enviando.current = false
    }
  }
  return (
    <form onSubmit={guardar}>
      <Aviso error={error} />
      <fieldset className="contents" disabled={guardando}>
        <div className="dos-columnas">
          <label>
            Nombre
            <input required maxLength={100} name="nombre" value={datos.nombre} onChange={cambiar} />
          </label>
          <label>
            Apellido
            <input
              required
              maxLength={100}
              name="apellido"
              value={datos.apellido}
              onChange={cambiar}
            />
          </label>
        </div>
        <label>
          Fecha de nacimiento
          <input
            required
            type="date"
            name="fecha_nacimiento"
            max={hoy}
            value={datos.fecha_nacimiento}
            onInput={cambiar}
            onChange={cambiar}
          />
        </label>
        <ImagenCatalogoForm
          campo="foto"
          etiqueta="Foto"
          actual={jugador?.foto}
          nombre={jugador?.nombre || datos.nombre}
          archivo={datos.foto}
          eliminar={eliminar}
          onArchivo={(foto) => {
            setDatos({ ...datos, foto })
            if (foto) setEliminar(false)
          }}
          onEliminar={setEliminar}
        />
        <div className="acciones">
          <button
            type="button"
            className="boton boton-borde"
            onClick={onCancelar}
            disabled={guardando}
          >
            Cancelar
          </button>
          <button className="boton boton-verde" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar jugador'}
          </button>
        </div>
      </fieldset>
    </form>
  )
}
export default JugadorForm
