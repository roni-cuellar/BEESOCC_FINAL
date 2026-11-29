import { createContext, useContext, useEffect, useState } from 'react'
import { Outlet } from 'react-router-dom'
import publicoService from '../services/publicoService'
import { mensajeError } from '../services/api'
import LigaCard from '../components/LigaCard'
import EstadoVista from '../components/EstadoVista'
import EncabezadoPagina from '../components/layout/EncabezadoPagina'
import BuscarLigaPorCodigo from '../components/BuscarLigaPorCodigo'
import { Boton } from '../components/ui'
import { seleccionarCampeonatos } from '../utils/espectador'

// Presenta una muestra de ligas publicadas y permite buscar por codigo
const CatalogoContext = createContext(null)

export function CatalogoEspectador() {
  const catalogo = useState(null)
  return (
    <CatalogoContext.Provider value={catalogo}>
      <Outlet />
    </CatalogoContext.Provider>
  )
}

export default function CampeonatosPublicosPage() {
  const [catalogo, setCatalogo] = useContext(CatalogoContext)
  const cargando = catalogo === null
  const ligas = catalogo?.ligas ?? []
  const error = catalogo?.error
  const actualizar = () => setCatalogo(null)

  useEffect(() => {
    if (!cargando) return
    let vigente = true
    async function consultar() {
      try {
        const datos = await publicoService.listar()
        if (vigente) setCatalogo({ ligas: seleccionarCampeonatos(datos) })
      } catch (e) {
        if (vigente) setCatalogo({ error: mensajeError(e) })
      }
    }
    consultar()
    return () => {
      vigente = false
    }
  }, [cargando, setCatalogo])
  return (
    <section className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
      <EncabezadoPagina
        ilustracion="publico"
        titulo="Campeonatos publicados"
        descripcion="Sigue la competición sin crear una cuenta."
        acciones={
          <Boton variante="secundario" disabled={cargando} onClick={actualizar}>
            Actualizar
          </Boton>
        }
      />
      <BuscarLigaPorCodigo />
      <EstadoVista
        cargando={cargando}
        error={error}
        vacio={!ligas.length}
        titulo="Aún no hay campeonatos publicados"
        texto="Cuando un organizador publique su campeonato, podrás consultarlo aquí."
        reintentar={actualizar}
      />
      {!cargando && !error && (
        <div className="grid items-stretch gap-6 md:grid-cols-2 xl:grid-cols-3">
          {ligas.map((liga) => (
            <LigaCard key={liga.id} liga={liga} publica />
          ))}
        </div>
      )}
    </section>
  )
}
