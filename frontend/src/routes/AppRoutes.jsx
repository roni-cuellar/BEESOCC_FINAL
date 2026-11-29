import { useEffect } from 'react'
import {
  Link,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
  useOutletContext,
} from 'react-router-dom'
import RutaPrivada from '../components/RutaPrivada'
import Navbar from '../components/Navbar'
import Footer from '../components/Footer'
import ArbitrajeLayout from '../components/ArbitrajeLayout'
import EquiposArbitrajePage from '../pages/EquiposArbitrajePage'
import DashboardLayout from '../components/DashboardLayout'
import AccesoLayout from '../components/AccesoLayout'
import AplicacionLayout from '../components/AplicacionLayout'
import InicioPage from '../pages/InicioPage'
import LoginPage from '../pages/LoginPage'
import RegistroPage from '../pages/RegistroPage'
import MisLigasPage from '../pages/MisLigasPage'
import CrearLigaPage from '../pages/CrearLigaPage'
import DashboardPage from '../pages/DashboardPage'
import ArbitrosPage from '../pages/ArbitrosPage'
import MisArbitrajesPage from '../pages/MisArbitrajesPage'
import PartidosArbitrajePage from '../pages/PartidosArbitrajePage'
import EquiposPage from '../pages/EquiposPage'
import JugadoresPage from '../pages/JugadoresPage'
import PartidosPage from '../pages/PartidosPage'
import PartidoDetallePage from '../pages/PartidoDetallePage'
import CalendarioPage from '../pages/CalendarioPage'
import TablaPage from '../pages/TablaPage'
import EstadisticasPage from '../pages/EstadisticasPage'
import CampeonatosPublicosPage, { CatalogoEspectador } from '../pages/CampeonatosPublicosPage'
import DetallePublicoPage, { ResumenPublicoPage } from '../pages/DetallePublicoPage'
import EliminacionPage from '../pages/EliminacionPage'
import GruposPage from '../pages/GruposPage'
import DeportePublicoPage from '../pages/DeportePublicoPage'
import SeleccionRolesPage from '../pages/SeleccionRolesPage'
import { EquipoPublicoPage, JugadorPublicoPage } from '../pages/FichasPublicasPage'

// Separa las rutas de acceso, administracion, arbitraje y consulta publica
function PublicLayout() {
  return (
    <>
      <a className="saltar-contenido" href="#contenido">
        Saltar al contenido
      </a>
      <Navbar />
      <main id="contenido" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
function TablaPrivada() {
  const { liga } = useOutletContext()
  if (liga.formato === 'grupos_eliminacion')
    return <Navigate to={'/ligas/' + liga.id + '/grupos'} replace />
  return liga.formato === 'eliminacion_directa' ? (
    <Navigate to={'/ligas/' + liga.id + '/cuadro'} replace />
  ) : (
    <TablaPage />
  )
}
function CalendarioPrivado() {
  const { liga } = useOutletContext()
  return liga.formato === 'grupos_eliminacion' ? (
    <GruposPage seccionInicial="calendario" />
  ) : (
    <CalendarioPage />
  )
}
function CuadroPrivado() {
  const { liga } = useOutletContext()
  return liga.formato === 'grupos_eliminacion' ? (
    <Navigate to={'/ligas/' + liga.id + '/grupos'} replace />
  ) : (
    <EliminacionPage />
  )
}
function AppRoutes() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView()
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return (
    <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<InicioPage />} />
        <Route
          path="*"
          element={
            <section className="pagina-provisional contenedor">
              <p className="etiqueta">404</p>
              <h1>Página no encontrada</h1>
              <Link className="boton boton-verde" to="/mis-ligas">
                Volver a Mis ligas
              </Link>
            </section>
          }
        />
      </Route>
      <Route element={<CatalogoEspectador />}>
        <Route element={<AplicacionLayout catalogo />}>
          <Route path="/campeonatos" element={<CampeonatosPublicosPage />} />
        </Route>
        <Route path="/campeonatos/:ligaId" element={<DetallePublicoPage />}>
          <Route index element={<ResumenPublicoPage />} />
          <Route path="clasificacion" element={<DeportePublicoPage />} />
          <Route path="estadisticas" element={<EstadisticasPage publica />} />
          <Route path="equipos/:equipoId" element={<EquipoPublicoPage />} />
          <Route path="jugadores/:jugadorId" element={<JugadorPublicoPage />} />
          {['tabla', 'grupos', 'cuadro'].map((ruta) => (
            <Route key={ruta} path={ruta} element={<Navigate to="../clasificacion" replace />} />
          ))}
        </Route>
      </Route>
      <Route element={<AccesoLayout />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/registro" element={<RegistroPage />} />
      </Route>
      <Route element={<RutaPrivada />}>
        <Route element={<AplicacionLayout />}>
          <Route path="/seleccion-roles" element={<SeleccionRolesPage />} />
        </Route>
        <Route element={<AplicacionLayout destino="/mis-ligas" etiqueta="Mis ligas" />}>
          <Route path="/mis-ligas" element={<MisLigasPage />} />
          <Route path="/ligas/nueva" element={<CrearLigaPage />} />
          <Route path="/ligas/:ligaId/editar" element={<CrearLigaPage />} />
        </Route>
        <Route element={<AplicacionLayout destino="/mis-arbitrajes" etiqueta="Mis arbitrajes" />}>
          <Route path="/mis-arbitrajes" element={<MisArbitrajesPage />} />
        </Route>
        <Route path="/mis-arbitrajes/:ligaId" element={<ArbitrajeLayout />}>
          <Route index element={<Navigate to="partidos" replace />} />
          <Route path="equipos" element={<EquiposArbitrajePage />} />
          <Route path="partidos" element={<PartidosArbitrajePage />} />
          <Route path="partidos/:partidoId" element={<PartidoDetallePage arbitral />} />
          <Route path="cuadro" element={<EliminacionPage arbitral />} />
          <Route path="grupos" element={<GruposPage arbitral />} />
          <Route path="*" element={<Navigate to="../partidos" replace />} />
        </Route>
        <Route path="/ligas/:ligaId" element={<DashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="arbitros" element={<ArbitrosPage />} />
          <Route path="equipos" element={<EquiposPage />} />
          <Route path="equipos/:equipoId" element={<EquipoPublicoPage publica={false} />} />
          <Route path="jugadores" element={<JugadoresPage />} />
          <Route path="jugadores/:jugadorId" element={<JugadorPublicoPage publica={false} />} />
          <Route path="partidos" element={<PartidosPage />} />
          <Route path="partidos/:partidoId" element={<PartidoDetallePage />} />
          <Route path="calendario" element={<CalendarioPrivado />} />
          <Route path="cuadro" element={<CuadroPrivado />} />
          <Route path="grupos" element={<GruposPage />} />
          <Route path="tabla" element={<TablaPrivada />} />
          <Route path="estadisticas" element={<EstadisticasPage />} />
          <Route
            path="*"
            element={
              <section className="panel">
                <h1>Página no encontrada</h1>
                <Link to="/mis-ligas" className="enlace-texto">
                  Volver a Mis Ligas
                </Link>
              </section>
            }
          />
        </Route>
      </Route>
    </Routes>
  )
}
export default AppRoutes
