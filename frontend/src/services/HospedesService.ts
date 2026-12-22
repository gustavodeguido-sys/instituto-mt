import { api } from '@/lib/api'
import type {
  DadosHistorico,
  EstadiaHistorico,
  EstatisticasHospedes,
  Hospede,
  NovaEstadiaHistorico,
  NovoHospede,
  PacienteCadastrado,
  RegistrarSaida,
  ResumoHospedes,
} from '@/types/hospedes'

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

// Estadias encerradas, da saída mais recente para a mais antiga (aba "Histórico").
export async function buscarHistorico(): Promise<EstadiaHistorico[]> {
  return api<EstadiaHistorico[]>('/hospedes/historico')
}

// Estatísticas do período ('AAAA-MM'). Sem início/fim: desde a primeira estadia.
export async function buscarEstatisticas(inicio?: string, fim?: string): Promise<EstatisticasHospedes> {
  // URLSearchParams monta a query só com o que foi informado (?inicio=2026-01).
  const params = new URLSearchParams()
  if (inicio) params.set('inicio', inicio)
  if (fim) params.set('fim', fim)
  const query = params.toString()
  return api<EstatisticasHospedes>(`/hospedes/estatisticas${query ? `?${query}` : ''}`)
}

// Pacientes já cadastrados, por nome: os formulários sugerem o cadastro de quem volta.
export async function buscarPacientes(): Promise<PacienteCadastrado[]> {
  return api<PacienteCadastrado[]>('/hospedes/pacientes')
}

// Registra uma estadia que já terminou (entrada e saída no passado): é o "Adicionar
// hóspede" com "Já saiu da casa" marcado.
export async function cadastrarEstadiaHistorico(dados: NovaEstadiaHistorico): Promise<EstadiaHistorico> {
  return api<EstadiaHistorico>('/hospedes/historico', { method: 'POST', body: JSON.stringify(dados) })
}

// Completa os dados de uma estadia encerrada. Os campos do paciente valem para todas
// as estadias dele; a situação clínica, só para esta.
export async function atualizarHistorico(id: string, dados: DadosHistorico): Promise<EstadiaHistorico> {
  return api<EstadiaHistorico>(`/hospedes/historico/${id}`, {
    method: 'PUT',
    body: JSON.stringify(dados),
  })
}

// Exclui uma estadia encerrada lançada por engano (só administrador; o backend confere).
export async function excluirEstadiaHistorico(id: string): Promise<void> {
  await api<void>(`/hospedes/historico/${id}`, { method: 'DELETE' })
}

// Check-out na data informada ('AAAA-MM-DD', até hoje). Nada é apagado; a hospedagem
// sai da lista e libera a vaga, mas continua no relatório de hospedagem.
export async function registrarSaida(id: string, dataSaida: string): Promise<void> {
  const corpo: RegistrarSaida = { dataSaida }
  await api<void>(`/hospedes/${id}/saida`, { method: 'POST', body: JSON.stringify(corpo) })
}
