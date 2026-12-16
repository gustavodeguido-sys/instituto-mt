import { api, baixarArquivo } from '@/lib/api'
import type {
  ArquivoRelatorio,
  CategoriaId,
  CategoriaRelatorio,
  NovoRelatorio,
} from '@/types/categorias'

 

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

// Baixa o arquivo de um relatório (GET /api/relatorios/{id}/download) com o token.
// O nome final vem do backend (Content-Disposition); o nomePadrao só é usado se faltar.
export async function baixarRelatorio(arquivo: ArquivoRelatorio): Promise<void> {
  await baixarArquivo(`/relatorios/${arquivo.id}/download`, `${arquivo.nome}.${arquivo.formato}`)
}
