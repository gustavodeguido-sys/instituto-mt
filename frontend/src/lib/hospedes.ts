import type { NovoHospede, NumeroQuarto, SituacaoClinica } from '@/types/hospedes'

// Lê o formulário de hóspede (components/CamposHospede) e monta o corpo da API.
// Usado no cadastro (NovoHospedeBtn) e na edição (EditarHospedeDialog). Fica num .ts
// à parte porque arquivo de componente deve exportar só componentes (Fast Refresh).
// O quarto vem por parâmetro: ele é um Select controlado, fora do FormData.
export function lerFormHospede(form: HTMLFormElement, quarto: NumeroQuarto): NovoHospede {
  const dados = new FormData(form)
  const parentesco = String(dados.get('parentesco') ?? '').trim()

  return {
    paciente: String(dados.get('paciente') ?? '').trim(),
    tipoTransplante: String(dados.get('tipoTransplante') ?? '').trim(),
    acompanhante: String(dados.get('acompanhante') ?? '').trim(),
    // Campo opcional: vazio vira null, como o contrato com a API pede.
    parentesco: parentesco === '' ? null : parentesco,
    quarto,
    dataEntrada: String(dados.get('dataEntrada')),
    situacao: dados.get('situacao') as SituacaoClinica,
  }
}
