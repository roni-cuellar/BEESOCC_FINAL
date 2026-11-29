import ImagenEntidad from './ImagenEntidad'
import Icono from './Icono'
// Muestra el equipo y las acciones disponibles en la vista
function EquipoCard({
  inscripcion,
  onEditar,
  onEstado,
  onEliminar,
  onDecision,
  onVerJugadores,
  plantillaVisible,
}) {
  const equipo = inscripcion.equipo
  return (
    <article className="panel equipo-card">
      <div className="fila-entre">
        <ImagenEntidad ruta={equipo.escudo} nombre={equipo.nombre} />
        <span className={'estado estado-' + inscripcion.estado}>
          {onVerJugadores
            ? inscripcion.estado === 'activo'
              ? 'Activo'
              : 'Inactivo'
            : inscripcion.estado}
        </span>
      </div>
      {!onVerJugadores && (
        <details className="menu-acciones">
          <summary aria-label={'Acciones de ' + equipo.nombre}>
            <Icono nombre="puntos" />
          </summary>
          <div>
            {onDecision ? (
              inscripcion.estado === 'activo' && (
                <button onClick={() => onDecision(inscripcion)}>Decisión administrativa</button>
              )
            ) : (
              <button onClick={() => onEstado(inscripcion)}>
                {inscripcion.estado === 'activo' ? 'Retirar equipo' : 'Reactivar equipo'}
              </button>
            )}
            <button className="peligro" onClick={() => onEliminar(inscripcion)}>
              Eliminar inscripción
            </button>
          </div>
        </details>
      )}
      <h2>{equipo.nombre}</h2>
      <p className="texto-suave">{equipo.ciudad}</p>
      {onVerJugadores ? (
        <button
          type="button"
          className="boton boton-borde"
          aria-expanded={plantillaVisible}
          onClick={(e) => onVerJugadores(inscripcion.id, e.currentTarget)}
        >
          Ver jugadores
        </button>
      ) : (
        <button className="boton boton-borde" onClick={() => onEditar(equipo)}>
          Editar equipo
        </button>
      )}
    </article>
  )
}
export default EquipoCard
