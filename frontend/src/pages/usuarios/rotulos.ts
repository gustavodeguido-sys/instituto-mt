import type { Perfil, Usuario } from '@/types/usuarios'

// Texto e cores do selo de perfil (tabela) e opções do Select de perfil (formulários).
export const perfis: Record<Perfil, { label: string; descricao: string; className: string }> = {
  admin: {
    label: 'Administrador',
    descricao: 'Usa o sistema e gerencia os usuários',
    className: 'bg-blue-50 text-blue-700',
  },
  usuario: {
    label: 'Usuário',
    descricao: 'Usa o sistema, sem acesso a esta tela',
    className: 'bg-slate-100 text-slate-600',
  },
}

// Situação da conta, na ordem de prioridade: desativada > senha provisória > ativa.
export function situacaoDe(usuario: Usuario): { label: string; className: string } {
  if (!usuario.ativo) return { label: 'Desativado', className: 'bg-slate-100 text-slate-500' }
  if (usuario.trocarSenha) {
    return { label: 'Senha provisória', className: 'bg-amber-50 text-amber-700' }
  }
  return { label: 'Ativo', className: 'bg-emerald-50 text-emerald-700' }
}
