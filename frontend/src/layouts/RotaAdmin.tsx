import { Navigate, Outlet } from 'react-router-dom'
import { lerSessao } from '@/services/AuthService'

/**
 * Rotas só de administrador (hoje, /usuarios). Fica dentro do AppLayout no App.tsx,
 * que já barrou quem não está logado; aqui só desviamos quem não é admin para o Resumo.
 * É conveniência de interface: quem protege de verdade é o backend (403 em /api/usuarios).
 */
export default function RotaAdmin() {
  if (lerSessao()?.perfil !== 'admin') return <Navigate to="/resumo" replace />
  return <Outlet />
}
