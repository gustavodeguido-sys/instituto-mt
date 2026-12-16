import { api, baixarArquivo } from '@/lib/api'
import type { NovoLancamento, PainelFinanceiro } from '@/types/financeiro'

// Todos os números da tela Financeiro para o mês ('AAAA-MM').
export async function buscarPainelFinanceiro(mes: string): Promise<PainelFinanceiro | null> {
  return api<PainelFinanceiro>(`/financeiro?mes=${mes}`)
}

// Registra uma arrecadação ou despesa (modal "Novo lançamento").
// O backend responde 201 sem corpo, por isso o retorno é void.
export async function registrarLancamento(dados: NovoLancamento): Promise<void> {
  await api<void>('/financeiro/lancamentos', { method: 'POST', body: JSON.stringify(dados) })
}

// Baixa a planilha (CSV) do mês. baixarArquivo (lib/api) envia o token: o fetch
// direto que havia aqui ia sem o Authorization e levava 401 do backend.
// O await só termina quando o download acaba (o botão mostra "exportando" de verdade).
export async function exportarFinanceiro(mes: string): Promise<void> {
  await baixarArquivo(`/financeiro/exportar?mes=${mes}`, `financeiro-${mes}.csv`)
}
