import type { CSSProperties } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import LoginPage from './pages/login/LoginPage'
import ResumoPage from './pages/resumo/ResumoPage'
import HospedesPage from './pages/hospedes/HospedesPage'
import RelatoriosPage from './pages/relatorios/RelatoriosPage'
import RelatorioCategoriaPage from './pages/relatorios/RelatorioCategoriaPage'
import AppLayout from './layouts/AppLayout'
import RotaAdmin from './layouts/RotaAdmin'
import ReunioesPage from './pages/reunioes/ReunioesPage'
import FinanceiroPage from './pages/financeiro/FinanceiroPage'
import UsuariosPage from './pages/usuarios/UsuariosPage'
import TrocarSenhaPage from './pages/trocar-senha/TrocarSenhaPage'
import { AvisoAtualizacao } from './components/AvisoAtualizacao'
import { Toaster } from './components/ui/sonner'

// Cores do toast passadas aqui: o index.css não define as variáveis --popover e
// --border que o componente do shadcn usa por padrão.
const estiloToast = {
  '--normal-bg': 'var(--color-white)',
  '--normal-text': 'var(--color-slate-800)',
  '--normal-border': 'var(--color-slate-200)',
  '--border-radius': '12px',
} as CSSProperties

export default function App() {
  return (
    <>
      {/* Fora das rotas: o aviso de versão nova aparece em qualquer tela, até no login. */}
      <AvisoAtualizacao />
      <Toaster theme="light" position="bottom-right" style={estiloToast} />

      <Routes>
        <Route path="/" element={<LoginPage />} />
        {/* Fora do AppLayout: com senha provisória, a pessoa ainda não "entrou". */}
        <Route path="/trocar-senha" element={<TrocarSenhaPage />} />
        <Route element={<AppLayout />}>
          <Route path="/resumo" element={<ResumoPage />} />
          <Route path="/hospedes" element={<HospedesPage />} />
          <Route path="/relatorios" element={<RelatoriosPage />} />
          <Route path="/relatorios/:categoria" element={<RelatorioCategoriaPage />} />
          <Route path="/reunioes" element={<ReunioesPage />} />
          <Route path="/financeiro" element={<FinanceiroPage />} />
          <Route element={<RotaAdmin />}>
            <Route path="/usuarios" element={<UsuariosPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
