import type { SituacaoHospede } from '@/types/hospedes'

// Texto e cores do selo de cada situação. As 3 situações clínicas também servem para o
// selo do histórico (SituacaoClinica é parte de SituacaoHospede).
export const situacoes: Record<SituacaoHospede, { label: string; className: string }> = {
  'pre-transplante': { label: 'Pré-transplante', className: 'bg-blue-50 text-blue-700' },
  'pos-transplante': { label: 'Pós-transplante', className: 'bg-emerald-50 text-emerald-700' },
  'internado-hc': { label: 'Internado no HC', className: 'bg-amber-50 text-amber-700' },
  'chegou-hoje': { label: 'Chegou hoje', className: 'bg-slate-100 text-slate-600' },
  'saida-prevista': { label: 'Saída prevista', className: 'bg-slate-100 text-slate-600' },
}
