import { useEffect } from 'react'
import Sidebar from '../Sidebar'
import useAuthStore from '../../stores/useAuthStore'

// Organiza la navegacion publica del campeonato
export default function MenuEspectador({ ligaId, abierta, onCerrar }) {
  const { usuario, verificado, verificar } = useAuthStore()
  useEffect(() => {
    if (!verificado) verificar()
  }, [verificado, verificar])

  return (
    <Sidebar
      ligaId={ligaId}
      abierta={abierta}
      onCerrar={onCerrar}
      espectador
      conSesion={Boolean(usuario)}
    />
  )
}
