import { useEffect } from 'react'
import SalirSesion from './SalirSesion'
import { Link, NavLink, Outlet } from 'react-router-dom'
import useAuthStore from '../stores/useAuthStore'
import logoClaro from '../assets/branding/nuevos/logo-fondo-blanco.png'
// Comparte la cabecera de la aplicacion entre sus secciones
function AplicacionLayout({ destino, etiqueta, catalogo = false }) {
  const { usuario, verificado, verificar } = useAuthStore()
  useEffect(() => {
    if (catalogo && !verificado) verificar()
  }, [catalogo, verificado, verificar])

  const sesionDisponible = !catalogo || Boolean(usuario)
  return (
    <div className="min-h-dvh bg-[#f5f7f6]">
      <a className="saltar-contenido" href="#contenido-app">
        Saltar al contenido
      </a>
      <header className="border-b border-borde bg-white">
        <div className="mx-auto flex min-h-20 max-w-7xl flex-wrap items-center justify-between gap-x-5 px-5 sm:px-8 lg:px-10">
          <Link
            className="marca-logo-claro"
            to={catalogo ? '/campeonatos' : '/seleccion-roles'}
            aria-label={catalogo ? 'BEESOCC, campeonatos' : 'BEESOCC, selección de roles'}
          >
            <img src={logoClaro} alt="BEESOCC" width="2172" height="724" />
          </Link>
          <nav
            className="flex flex-wrap items-center gap-2 text-sm"
            aria-label="Navegación de la aplicación"
          >
            {destino && (
              <NavLink
                className="flex min-h-11 items-center rounded-lg px-3 font-semibold text-marca-oscuro hover:bg-green-50"
                to={destino}
              >
                {etiqueta}
              </NavLink>
            )}
            {(destino || catalogo) && sesionDisponible && (
              <Link
                className="flex min-h-11 items-center rounded-lg px-3 text-marca-oscuro hover:bg-green-50"
                to="/seleccion-roles"
              >
                Cambiar rol
              </Link>
            )}
            {sesionDisponible ? (
              <SalirSesion className="flex min-h-11 items-center rounded-lg px-3 text-gris hover:bg-gray-50" />
            ) : (
              <Link
                className="flex min-h-11 items-center rounded-lg px-3 text-marca-oscuro hover:bg-green-50"
                to="/login"
              >
                Iniciar sesión
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main id="contenido-app" tabIndex={-1}>
        <Outlet />
      </main>
    </div>
  )
}
export default AplicacionLayout
