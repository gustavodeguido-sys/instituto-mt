import { api } from '@/lib/api'
import type { DadosUsuario, NovoUsuario, Usuario } from '@/types/usuarios'

// Acesso à API de usuários (/api/usuarios). Só administradores: para os outros o
// backend responde 403, e o item nem aparece no menu.

export async function buscarUsuarios(): Promise<Usuario[]> {
  return api<Usuario[]>('/usuarios')
}

export async function cadastrarUsuario(dados: NovoUsuario): Promise<Usuario> {
  return api<Usuario>('/usuarios', { method: 'POST', body: JSON.stringify(dados) })
}

export async function atualizarUsuario(id: string, dados: DadosUsuario): Promise<Usuario> {
  return api<Usuario>(`/usuarios/${id}`, { method: 'PUT', body: JSON.stringify(dados) })
}

// Desativar não apaga: a pessoa só deixa de conseguir entrar. Reativar desfaz.
export async function desativarUsuario(id: string): Promise<void> {
  await api<void>(`/usuarios/${id}/desativar`, { method: 'POST' })
}

export async function reativarUsuario(id: string): Promise<void> {
  await api<void>(`/usuarios/${id}/reativar`, { method: 'POST' })
}

// Para quem esqueceu a senha: o administrador define uma provisória, e a pessoa
// é obrigada a trocá-la no próximo acesso.
export async function redefinirSenha(id: string, senhaProvisoria: string): Promise<void> {
  await api<void>(`/usuarios/${id}/redefinir-senha`, {
    method: 'POST',
    body: JSON.stringify({ senhaProvisoria }),
  })
}
