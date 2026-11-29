import { describe, expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import DetallePublicoPage, {
  CampeonPublico,
  ResumenPublico,
} from '../../src/pages/DetallePublicoPage'
import { FichaEquipo, FichaJugador } from '../../src/pages/FichasPublicasPage'
import MenuEspectador from '../../src/components/visualizador/MenuEspectador'
import { SalonFamaContenido } from '../../src/components/visualizador/SalonFama'
import EstadisticasPage from '../../src/pages/EstadisticasPage'
import { pasoDeslizamiento, ultimosResultados } from '../../src/utils/espectador'

const sesion = vi.hoisted(() => ({ usuario: { id: 1 }, verificado: true }))
vi.mock('../../src/stores/useAuthStore', () => ({ default: () => sesion }))

const render = (elemento) => renderToStaticMarkup(<MemoryRouter>{elemento}</MemoryRouter>)
const equipo = {
  id: 7,
  nombre: 'Águilas',
  escudo: 'https://example.test/escudo.png',
  ciudad: 'Bogotá',
}
const jugador = {
  id: 9,
  nombre: 'Carlos',
  apellido: 'Pérez',
  foto: 'https://example.test/foto.png',
}

describe('espectador', () => {
  it('solo navega con un gesto horizontal intencional en el carrusel', () => {
    expect(pasoDeslizamiento(-65, 10)).toBe(1)
    expect(pasoDeslizamiento(65, -10)).toBe(-1)
    expect(pasoDeslizamiento(30, 0)).toBe(0)
    expect(pasoDeslizamiento(-60, 90)).toBe(0)
  })
  it('ofrece las tres secciones y el cambio de rol', () => {
    const html = render(<MenuEspectador ligaId="8" />)
    for (const ruta of [
      '/campeonatos/8',
      '/campeonatos/8/clasificacion',
      '/campeonatos/8/estadisticas',
      '/seleccion-roles',
    ]) {
      expect(html).toContain(`href="${ruta}"`)
    }
    expect(html).toContain('id="sidebar-liga"')
    expect(html).toContain('bg-marca-oscuro')
    expect(html).toContain('Ver campeonatos')
    expect(html).toContain('>Salir<')
  })

  it('ofrece Inicio activo e inicio de sesión al espectador anónimo', () => {
    sesion.usuario = null
    try {
      const html = renderToStaticMarkup(
        <MemoryRouter initialEntries={['/campeonatos/8']}>
          <Routes>
            <Route path="/campeonatos/:ligaId" element={<DetallePublicoPage />} />
          </Routes>
        </MemoryRouter>,
      )
      expect(html).toContain('aria-controls="sidebar-liga"')
      expect(html).toContain('aria-current="page"')
      expect(html).toContain('href="/login"')
      expect(html).not.toContain('Cambiar rol')
      expect(html).not.toContain('Configuración')
    } finally {
      sesion.usuario = { id: 1 }
    }
  })

  it('enlaza las fichas públicas y muestra escudo, fotografía, dorsal y posición', () => {
    expect(
      render(<ResumenPublico equipos={[{ inscripcion_id: 1, equipo }]} partidos={[]} />),
    ).toContain('href="/equipos/7"')
    const lista = render(
      <FichaEquipo
        equipo={equipo}
        estado="activo"
        plantilla={[
          { jugador, dorsal: 10, posicion: 'Delantero' },
          { jugador: { id: 12, nombre: 'Ana', apellido: 'Ruiz' } },
        ]}
      />,
    )
    for (const texto of [equipo.escudo, 'Bogotá', 'Dorsal 10', 'Delantero', '/jugadores/9'])
      expect(lista).toContain(texto)
    expect(lista).toContain(jugador.foto)
    expect(lista).toContain('>AR<')
    expect(lista).toContain('Ver perfil')
    expect(lista).not.toContain('<table')
    const ficha = render(
      <FichaJugador
        jugador={jugador}
        equipos={[
          { equipo, dorsal: 10, posicion: 'Delantero', vigente: true },
          { equipo: { id: 11, nombre: 'Leones' }, dorsal: 8, vigente: false },
        ]}
        equipoOrigen={11}
        totales={{ goles: 3 }}
      />,
    )
    for (const texto of [jugador.foto, 'Dorsal 10', '/equipos/7', 'Tarjetas amarillas', '>3<'])
      expect(ficha).toContain(texto)
    expect(ficha).not.toContain('/ligas/')
    expect(ficha).toMatch(/<a[^>]*href="\/equipos\/11"[^>]*>Volver al equipo<\/a>/)
  })

  it('solo destaca al campeón de un campeonato finalizado cuando el backend lo confirma', () => {
    expect(render(<CampeonPublico liga={{ estado: 'en_curso' }} campeon={equipo} />)).toBe('')
    expect(render(<CampeonPublico liga={{ estado: 'finalizado' }} />)).toContain(
      'No hay un campeón confirmado',
    )
    expect(render(<CampeonPublico liga={{ estado: 'finalizado' }} campeon={equipo} />)).toContain(
      equipo.escudo,
    )
  })

  it('el salón de la fama usa datos disponibles y no duplica a un jugador para completar puestos', () => {
    const lider = { jugador_id: 9, nombre: 'Carlos', apellido: 'Pérez', total: 4 }
    const html = render(
      <SalonFamaContenido
        ligaId={8}
        consultas={{
          goles: { datos: { resultados: [lider, lider] } },
          asistencias: { datos: { resultados: [] } },
          tabla: {},
        }}
        podios={[
          { id: 'general', equipos: [{ equipo_id: 7, nombre: 'Águilas', posicion: 1, PTS: 3 }] },
        ]}
        consultaPartidos={{}}
        partidos={[]}
      />,
    )
    expect(html).toContain('Máximo goleador')
    expect(html).not.toContain('Segundo goleador')
    expect(html).toContain('Todavía no hay registros')
    expect(html).toContain('3 puntos')
    expect(html).toContain('Todavía no hay partidos finalizados')
    expect(html.match(/aria-roledescription="diapositiva"/g)).toHaveLength(4)
    expect(html.match(/hidden="" class="salon-diapositiva"/g)).toHaveLength(3)
    expect(html.match(/aria-current="true"/g)).toHaveLength(1)
  })

  it('usa identidades por ID y envía ambos puestos al ranking correspondiente', () => {
    const lider = { jugador_id: 9, nombre: 'Carlos', apellido: 'Pérez', total: 5 }
    const segundo = { jugador_id: 11, nombre: 'Ana', apellido: 'Ruiz', total: 2 }
    const html = render(
      <SalonFamaContenido
        ligaId={8}
        consultas={{
          goles: { datos: { resultados: [lider, { ...lider, jugador_id: '9' }, segundo] } },
          asistencias: { datos: { resultados: [segundo, lider] } },
          tabla: {},
        }}
        identidades={{
          jugadores: [
            { jugador_id: '9', foto: jugador.foto },
            { jugador_id: 11, foto: 'javascript:alert(1)' },
          ],
          equipos: [{ id: 7, escudo: equipo.escudo }],
        }}
        podios={[
          {
            id: 1,
            nombre: 'Grupo A',
            equipos: [{ equipo_id: 7, nombre: 'Águilas', posicion: 1, PTS: 6 }],
          },
          {
            id: 2,
            nombre: 'Grupo B',
            equipos: [{ equipo_id: 8, nombre: 'Leones', posicion: 2, PTS: 3 }],
          },
        ]}
        consultaPartidos={{}}
      />,
    )
    expect(html.match(/href="\/campeonatos\/8\/estadisticas\?tipo=goleadores"/g)).toHaveLength(2)
    expect(html.match(/href="\/campeonatos\/8\/estadisticas\?tipo=asistencias"/g)).toHaveLength(2)
    for (const texto of [
      jugador.foto,
      '>AR<',
      'Segundo goleador',
      'Segundo asistidor',
      'Grupo A',
      'Grupo B',
      equipo.escudo,
      'Puesto 1',
      '6 puntos',
    ])
      expect(html).toContain(texto)
    expect(html).not.toMatch(/javascript:|href="[^"]*\/jugadores\/|<ol/)
  })

  it.each([
    ['asistencias', 'Asistencias'],
    ['invalido', 'Goleadores'],
    ['constructor', 'Goleadores'],
  ])('selecciona el botón correcto de estadísticas públicas para %s', (tipo, titulo) => {
    const html = renderToStaticMarkup(
      <MemoryRouter initialEntries={[`/campeonatos/8/estadisticas?tipo=${tipo}`]}>
        <Routes>
          <Route path="/campeonatos/:ligaId/estadisticas" element={<EstadisticasPage publica />} />
        </Routes>
      </MemoryRouter>,
    )
    expect(html).toMatch(new RegExp(`aria-pressed="true"[^>]*>${titulo}</button>`))
  })

  it('ordena los tres últimos resultados y excluye encuentros sin finalizar', () => {
    const datos = [
      { id: 1, estado: 'finalizado', fecha_hora: '2026-11-19' },
      { id: 2, estado: 'finalizado', fecha_hora: '2026-11-21' },
      { id: 3, estado: 'en_curso', fecha_hora: '2026-11-22' },
      { id: 4, estado: 'finalizado', oficializado_at: '2026-11-23' },
      { id: 5, estado: 'finalizado', fecha_hora: '2026-11-18' },
    ]
    expect(ultimosResultados(datos).map((p) => p.id)).toEqual([4, 2, 1])
  })
})
