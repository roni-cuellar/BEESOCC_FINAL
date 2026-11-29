import { BrowserRouter } from 'react-router-dom'
import AppRoutes from './routes/AppRoutes.jsx'
import './styles/global.css'
import './styles/inicio.css'
import './styles/aplicacion.css'
import './styles/tailwind.css'

// Conecta las rutas con el estado de la sesion
function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}
export default App
