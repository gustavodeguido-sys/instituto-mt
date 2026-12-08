import { api } from '@/lib/api'
import type {
  ArquivoRelatorio,
  CategoriaId,
  CategoriaRelatorio,
  NovoRelatorio,
} from '@/types/categorias'

// Ainda não há backend: as funções retornam listas vazias para as telas
// renderizarem o estado vazio. Quando a API existir, basta trocar o corpo
// por um fetch mantendo as mesmas assinaturas.

// Contagem, última atualização e selo de cada categoria no mês ('AAAA-MM').
export async function buscarResumoCategorias(mes: string): Promise<CategoriaRelatorio[]> {
   // ex.: fetch(`/api/relatorios/categorias?mes=${mes}`)
  return api<CategoriaRelatorio[]>(`/relatorios/categorias?mes=${mes}`)
}

// Últimos arquivos gerados, de qualquer categoria (tabela do hub).
export async function buscarRelatoriosRecentes(limite = 5): Promise<ArquivoRelatorio[]> {
   // ex.: fetch(`/api/relatorios?limite=${limite}`)
  return api<ArquivoRelatorio[]>(`/relatorios?limite=${limite}`) 
}

// Arquivos do mês; sem categoria, devolve os de todas.
export async function buscarRelatorios(
  mes: string,
  categoria?: CategoriaId,
): Promise<ArquivoRelatorio[]> {
  const params = new URLSearchParams({ mes })
  if (categoria) params.set('categoria', categoria) // ex.: fetch(`/api/relatorios?mes=${mes}&categoria=${categoria}`)
  return api<ArquivoRelatorio[]>(`/relatorios?${params}`)
}

// Pede ao backend para gerar um novo arquivo de relatório.
export async function gerarRelatorio(dados: NovoRelatorio): Promise<void> {
  await api<void>('/relatorios', { method: 'POST', body: JSON.stringify(dados)}) // ex.: fetch('/api/relatorios', { method: 'POST', body: JSON.stringify(dados) })
}
