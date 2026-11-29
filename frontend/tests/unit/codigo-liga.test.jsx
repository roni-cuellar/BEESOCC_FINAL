import { expect, it, vi } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import LigaCard from '../../src/components/LigaCard'
import { seleccionarCampeonatos } from '../../src/utils/espectador'
import AppRoutes from '../../src/routes/AppRoutes'
import api from '../../src/services/api'
import publicoService from '../../src/services/publicoService'

const sesion = vi.hoisted(() => ({ usuario: null, verificado: true }))
vi.mock('../../src/stores/useAuthStore', () => ({ default: () => sesion }))

const liga = {
  id: 12,
  nombre: 'Copa de prueba',
  temporada: '2026',
  estado: 'planificacion',
  codigo_liga: 'F7RK28WBQ5',
}

it('muestra el código y su botón solo en la tarjeta de gestión', () => {
  const tarjeta = (publica) =>
    renderToStaticMarkup(
      <MemoryRouter>
        <LigaCard liga={liga} publica={publica} />
      </MemoryRouter>,
    )
  expect(tarjeta(false)).toContain(liga.codigo_liga)
  expect(tarjeta(false)).toContain('Copiar código de Copa de prueba')
  expect(tarjeta(false)).toContain('/ligas/12/dashboard')
  expect(tarjeta(true)).not.toContain(liga.codigo_liga)
  expect(tarjeta(true)).not.toContain('Copiar')
  expect(tarjeta(true)).toContain('/campeonatos/12')
})

const renderRuta = (ruta) =>
  renderToStaticMarkup(
    <MemoryRouter initialEntries={[ruta]}>
      <AppRoutes />
    </MemoryRouter>,
  )

it('muestra el encabezado blanco y el buscador sin exigir sesión', () => {
  const html = renderRuta('/campeonatos')
  expect(html).toContain('Campeonatos publicados')
  expect(html).toContain('Código de liga')
  expect(html).toContain('Buscar liga')
  expect(html).toContain('border-b border-borde bg-white')
  expect(html).toContain('Iniciar sesión')
  expect(html).not.toMatch(/Cambiar rol|>Salir<|Características|Cómo funciona|>Inicio</)
})

it('en sesión muestra Cambiar rol y Salir, y conserva el menú de la portada', () => {
  sesion.usuario = { id: 7, name: 'Ana' }
  try {
    const catalogo = renderRuta('/campeonatos')
    expect(catalogo).toContain('Cambiar rol')
    expect(catalogo).toContain('>Salir<')
    expect(catalogo).not.toContain('Iniciar sesión')
    const inicio = renderRuta('/')
    expect(inicio).toContain('Características')
    expect(inicio).toContain('Cómo funciona')
  } finally {
    sesion.usuario = null
  }
})

it.each([0, 1, 3, 5, 8])(
  'selecciona hasta cinco entre %i ligas sin duplicar ni modificar la lista',
  (total) => {
    const ligas = Array.from({ length: total }, (_, id) => ({ id }))
    const muestra = seleccionarCampeonatos(ligas)
    expect(muestra).toHaveLength(Math.min(total, 5))
    expect(new Set(muestra.map(({ id }) => id)).size).toBe(muestra.length)
    expect(ligas.map(({ id }) => id)).toEqual(Array.from({ length: total }, (_, id) => id))
    if (total <= 5) expect(muestra).toEqual(ligas)
  },
)

it('una nueva consulta puede elegir ligas diferentes aunque la respuesta incluya duplicados', () => {
  const ligas = Array.from({ length: 8 }, (_, id) => ({ id }))
  const azar = vi.spyOn(Math, 'random')
  try {
    const primera = seleccionarCampeonatos([...ligas, ligas[0]])
    azar.mockReturnValue(0.999)
    const segunda = seleccionarCampeonatos(ligas)
    azar.mockReturnValue(0)
    expect(seleccionarCampeonatos(ligas)).toEqual(ligas.slice(0, 5))
    expect(segunda.map(({ id }) => id)).toEqual([7, 0, 1, 2, 3])
    expect(new Set(primera.map(({ id }) => id)).size).toBe(5)
  } finally {
    azar.mockRestore()
  }
})

it('consulta por código con el contrato público de lectura', async () => {
  const peticion = vi.spyOn(api, 'get').mockResolvedValue({ data: { id: liga.id } })
  try {
    const { signal } = new AbortController()
    expect(await publicoService.porCodigo(liga.codigo_liga, signal)).toEqual({ id: liga.id })
    expect(peticion).toHaveBeenCalledWith('/publico/campeonatos/por-codigo', {
      params: { codigo: liga.codigo_liga },
      withCredentials: false,
      withXSRFToken: false,
      signal,
    })
  } finally {
    peticion.mockRestore()
  }
})
