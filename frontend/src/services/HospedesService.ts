import { api } from '@/lib/api'
import type { Hospede, NovoHospede, ResumoHospedes } from '@/types/hospedes'

// Acesso à API de hóspedes (/api/hospedes). Todas passam pelo api(), que envia o token.

export async function buscarHospedes(): Promise<Hospede[]> {
  return api<Hospede[]>('/hospedes')
}

export async function buscarResumoHospedes(): Promise<ResumoHospedes> {
  return api<ResumoHospedes>('/hospedes/resumo')
}

export async function cadastrarHospede(dados: NovoHospede): Promise<Hospede> {
  return api<Hospede>('/hospedes', { method: 'POST', body: JSON.stringify(dados) })
}

// Corrige os dados de uma hospedagem em andamento (mesmo corpo do cadastro).
export async function atualizarHospede(id: string, dados: NovoHospede): Promise<Hospede> {
  return api<Hospede>(`/hospedes/${id}`, { method: 'PUT', body: JSON.stringify(dados) })
}

// Check-out: o backend grava a data de saída (hoje). Nada é apagado; a hospedagem
// sai da lista e libera a vaga, mas continua no relatório de hospedagem.
export async function registrarSaida(id: string): Promise<void> {
  await api<void>(`/hospedes/${id}/saida`, { method: 'POST' })
}
