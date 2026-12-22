import type {
  DadosPaciente,
  EstadiaHistorico,
  Hospede,
  NovaEstadiaHistorico,
  NovoHospede,
  NumeroQuarto,
  SituacaoClinica,
  TipoTransplante,
} from '@/types/hospedes'

// Helpers dos formulários de hóspede. Ficam num .ts à parte porque arquivo de componente
// deve exportar só componentes (Fast Refresh).

// Nome de cada tipo de transplante na tela. Record<TipoTransplante, ...>: se um tipo
// novo entrar na lista, o TypeScript obriga a dar um rótulo a ele aqui.
export const ROTULOS_TIPO_TRANSPLANTE: Record<TipoTransplante, string> = {
  figado: 'Fígado',
  rim: 'Rim',
  intestino: 'Intestino',
  pancreas: 'Pâncreas',
  multiplo: 'Múltiplo (mais de um órgão)',
}

// Formulário de paciente em branco (paciente novo).
export const PACIENTE_VAZIO: DadosPaciente = {
  pacienteId: null,
  paciente: '',
  tipoTransplante: null,
  cidade: null,
  uf: null,
  dataNascimento: null,
}

// Dados do paciente de uma hospedagem (em andamento ou do histórico), para abrir o
// formulário de edição já preenchido.
export function dadosPacienteDe(origem: Hospede | EstadiaHistorico): DadosPaciente {
  return {
    pacienteId: origem.pacienteId,
    paciente: origem.paciente,
    tipoTransplante: origem.tipoTransplante,
    cidade: origem.cidade,
    uf: origem.uf,
    dataNascimento: origem.dataNascimento,
  }
}

// Antes de enviar: tira espaços sobrando e transforma campo opcional vazio em null
// ("não informado" para a API, e não uma cidade chamada "").
export function limparDadosPaciente(dados: DadosPaciente): DadosPaciente {
  const texto = (valor: string | null) => valor?.trim() || null
  return {
    pacienteId: dados.pacienteId,
    paciente: dados.paciente.trim(),
    tipoTransplante: dados.tipoTransplante,
    cidade: texto(dados.cidade),
    uf: dados.uf,
    dataNascimento: dados.dataNascimento || null,
  }
}

// Lê o formulário de hóspede (components/CamposHospede) e monta o corpo da API.
// Usado no cadastro (NovoHospedeBtn) e na edição (EditarHospedeDialog).
// O quarto e o paciente vêm por parâmetro: são campos controlados, fora do FormData.
// O tipo de transplante já vem conferido pelo chamador (Select não tem `required`):
// o tipo do parâmetro exige que ele não seja null.
export function lerFormHospede(
  form: HTMLFormElement,
  quarto: NumeroQuarto,
  paciente: DadosPaciente & { tipoTransplante: TipoTransplante },
): NovoHospede {
  const dados = new FormData(form)
  const parentesco = String(dados.get('parentesco') ?? '').trim()
  const p = limparDadosPaciente(paciente)

  return {
    ...p,
    tipoTransplante: paciente.tipoTransplante,
    acompanhante: String(dados.get('acompanhante') ?? '').trim(),
    // Campo opcional: vazio vira null, como o contrato com a API pede.
    parentesco: parentesco === '' ? null : parentesco,
    quarto,
    dataEntrada: String(dados.get('dataEntrada')),
    situacao: dados.get('situacao') as SituacaoClinica,
  }
}

// Mesmo formulário com "Já saiu da casa" marcado: vira uma estadia encerrada (vai para
// o Histórico, sem quarto). O tipo de transplante e a situação podem ficar sem
// informação, como no histórico importado da planilha.
export function lerFormEstadiaEncerrada(
  form: HTMLFormElement,
  paciente: DadosPaciente,
): NovaEstadiaHistorico {
  const dados = new FormData(form)
  const parentesco = String(dados.get('parentesco') ?? '').trim()
  // A opção "Não informada" do select tem value "": vira null.
  const situacao = String(dados.get('situacao') ?? '')

  return {
    ...limparDadosPaciente(paciente),
    acompanhante: String(dados.get('acompanhante') ?? '').trim(),
    parentesco: parentesco === '' ? null : parentesco,
    dataEntrada: String(dados.get('dataEntrada')),
    dataSaida: String(dados.get('dataSaida')),
    situacaoClinica: situacao === '' ? null : (situacao as SituacaoClinica),
  }
}
