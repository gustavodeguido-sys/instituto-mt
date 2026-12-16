import type { FormatoReuniao, NovaReuniao, Participante } from '@/types/reunioes'

export const ROTULOS_FORMATO: Record<FormatoReuniao, string> = {
  online: 'Online',
  presencial: 'Presencial',
}

// Lê os campos do formulário (CamposReuniao) e monta o corpo que a API espera.
// O formulário ainda não tem escolha de participantes, então quem chama decide:
// [] ao agendar, e a lista atual ao editar (senão o PUT apagaria os participantes).
export function lerFormReuniao(form: HTMLFormElement, participantes: Participante[]): NovaReuniao {
  const dados = new FormData(form)
  return {
    titulo: String(dados.get('titulo') ?? '').trim(),
    data: String(dados.get('data')),
    horaInicio: String(dados.get('horaInicio')),
    horaFim: String(dados.get('horaFim')),
    formato: dados.get('formato') as FormatoReuniao,
    local: String(dados.get('local') ?? '').trim(),
    participantes,
    // Pauta: um item por linha; linhas em branco são descartadas.
    pauta: String(dados.get('pauta') ?? '')
      .split('\n')
      .map((item) => item.trim())
      .filter(Boolean),
  }
}

function paraData(iso: string) {
  const [ano, mes, dia] = iso.split('-').map(Number)
  return new Date(ano, mes - 1, dia)
}

// '2026-10-23' -> { dia: '23', semana: 'qui', mes: 'outubro', mesCurto: 'out' }
export function partesDaData(iso: string) {
  const data = paraData(iso)
  const mes = data.toLocaleDateString('pt-BR', { month: 'long' })
  return {
    dia: String(data.getDate()).padStart(2, '0'),
    semana: data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''),
    mes,
    mesCurto: mes.slice(0, 3),
  }
}

// 'hoje', 'amanhã', 'em 4 dias'
export function contagemRegressiva(iso: string) {
  const hoje = new Date()
  hoje.setHours(0, 0, 0, 0)
  const dias = Math.round((paraData(iso).getTime() - hoje.getTime()) / 86_400_000)
  if (dias === 0) return 'hoje'
  if (dias === 1) return 'amanhã'
  return `em ${dias} dias`
}

// 'Carla Ramos' -> 'CR'
export function iniciais(nome: string) {
  const partes = nome.trim().split(/\s+/)
  const primeira = partes[0]?.[0] ?? ''
  const ultima = partes.length > 1 ? partes[partes.length - 1][0] : ''
  return (primeira + ultima).toUpperCase()
}
