import type { EstadiaHistorico } from '@/types/hospedes'

// "Divinópolis - MG"; só a parte que existir; null se não houver nenhuma.
export function formatarOrigem(cidade: string | null, uf: string | null) {
  const partes = [cidade, uf].filter(Boolean)
  return partes.length > 0 ? partes.join(' - ') : null
}

// O que ainda falta preencher numa estadia do histórico (para as estatísticas).
// Lista vazia = completa. Quarto não entra: o histórico da planilha não tem quarto, e
// ele não é usado nas estatísticas.
export function pendenciasDaEstadia(estadia: EstadiaHistorico): string[] {
  const faltando: string[] = []
  if (!estadia.dataNascimento) faltando.push('nascimento')
  if (!estadia.tipoTransplante) faltando.push('tipo de transplante')
  if (!estadia.cidade || !estadia.uf) faltando.push('origem')
  if (!estadia.situacaoClinica) faltando.push('situação')
  return faltando
}

// "1 dia", "30 dias". Saída no mesmo dia da entrada aparece como "0 dias".
export function formatarDias(dias: number) {
  return `${dias} ${dias === 1 ? 'dia' : 'dias'}`
}
