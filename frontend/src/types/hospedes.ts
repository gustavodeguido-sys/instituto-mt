export type SituacaoClinica = 
  | 'pre-transplante' 
  | 'pos-transplante'
  | 'internado-hc'


export type SituacaoHospede =
     SituacaoClinica
  | 'chegou-hoje'
  | 'saida-prevista'

export type FiltroHospedes =
  | 'todos'
  | SituacaoClinica

// Órgãos atendidos pela casa (divisão de transplantes do aparelho digestivo, mais rim).
// Mesmo truque do NUMEROS_QUARTO: o tipo é derivado da lista. Espelha o enum
// TipoTransplante do Java (CHECK na migration V8). Rótulos em lib/hospedes.ts.
// 'multiplo' = mais de um órgão.
export const TIPOS_TRANSPLANTE = ['figado', 'rim', 'intestino', 'pancreas', 'multiplo'] as const
export type TipoTransplante = (typeof TIPOS_TRANSPLANTE)[number]

export interface Hospede {
  id: string
  pacienteId: string
  paciente: string
  // Obrigatório no cadastro; null só se um texto antigo não foi reconhecido na V8.
  tipoTransplante: TipoTransplante | null
  // Origem e nascimento do paciente (opcionais; alimentam as estatísticas).
  cidade: string | null
  uf: Uf | null
  dataNascimento: string | null
  // Obrigatório: nenhum paciente se hospeda sozinho (NOT NULL no banco).
  acompanhante: string
  parentesco: string | null
  quarto: string
  dataEntrada: string
  // Selo calculado pelo backend para a tabela (pode ser 'chegou-hoje' ou 'saida-prevista').
  situacao: SituacaoHospede
  // Situação clínica gravada no banco: é ela que o formulário de edição mostra,
  // já que o selo acima às vezes esconde a situação real ("chegou hoje").
  situacaoClinica: SituacaoClinica
}

export interface ResumoHospedes {
  hospedadosAgora: number
  capacidadeTotal: number
  pacientes: number
  preTransplante: number
  posTransplante: number
  internadosHc: number
  acompanhantes: number
  vagasLivres: number
  saidasPrevistasSemana: number
}

// Quartos da casa (tabela quarto, migrations V2/V3). O formulário oferece só estes
// números em uma lista, evitando erro de digitação ("1" x "01").
// `as const` congela os valores: o TypeScript passa a conhecer cada texto exato, e
// NumeroQuarto vira a união '01' | '02' | '03' | '04' derivada da própria lista
// (assim os dois nunca ficam fora de sincronia).
export const NUMEROS_QUARTO = ['01', '02', '03', '04'] as const
export type NumeroQuarto = (typeof NUMEROS_QUARTO)[number]

// Siglas dos estados, na mesma ordem do CHECK da coluna paciente.uf (migration V7).
// Mesmo truque do NUMEROS_QUARTO: Uf vira a união 'AC' | 'AL' | ... derivada da lista.
export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG', 'PA',
  'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const
export type Uf = (typeof UFS)[number]

// Uma estadia encerrada (aba "Histórico"), com os dados do paciente que as estatísticas
// usam. null = "não informado": o histórico importado da planilha não tinha esses dados,
// que vão sendo completados pela própria aba. Espelha o EstadiaHistoricoDto.
export interface EstadiaHistorico {
  id: string
  // Os dados do paciente (nome, tipo, origem, nascimento) valem para todas as estadias dele.
  pacienteId: string
  paciente: string
  tipoTransplante: TipoTransplante | null
  cidade: string | null
  uf: Uf | null
  dataNascimento: string | null
  acompanhante: string
  quarto: string | null
  dataEntrada: string
  dataSaida: string
  // Dias entre entrada e saída (mesma conta da coluna "Nº dias" da planilha).
  dias: number
  situacaoClinica: SituacaoClinica | null
}

// Corpo do PUT /api/hospedes/historico/{id}. Só o nome é obrigatório.
// As datas corrigem a estadia (ex.: saída gravada com o dia errado); o backend aceita
// null nelas e mantém a data atual.
export type DadosHistorico = Pick<
  EstadiaHistorico,
  | 'paciente'
  | 'tipoTransplante'
  | 'cidade'
  | 'uf'
  | 'dataNascimento'
  | 'situacaoClinica'
  | 'dataEntrada'
  | 'dataSaida'
>

// Paciente já cadastrado (GET /api/hospedes/pacientes). Os formulários sugerem o cadastro
// existente quando o nome digitado bate, para quem volta à casa não virar outro paciente.
export interface PacienteCadastrado {
  id: string
  nome: string
  tipoTransplante: TipoTransplante | null
  cidade: string | null
  uf: Uf | null
  dataNascimento: string | null
  // Entrada da estadia mais recente (ajuda a reconhecer a pessoa).
  ultimaEntrada: string | null
  // Está na casa ou tem entrada agendada: não pode ganhar outro check-in.
  hospedagemEmAberto: boolean
}

// Parte "paciente" dos formulários (cadastro, edição, estadia antiga).
// pacienteId null = paciente novo; preenchido = reaproveita o cadastro existente.
export interface DadosPaciente {
  pacienteId: string | null
  paciente: string
  tipoTransplante: TipoTransplante | null
  cidade: string | null
  uf: Uf | null
  dataNascimento: string | null
}

// Dados do formulário de cadastro: sem id (gerado pelo banco), com a situação restrita
// aos 3 valores clínicos e o quarto restrito à lista acima. Espelha o NovoHospedeDto.
// Hospede.quarto continua string: é o que a API devolve, sem depender desta lista.
// O mesmo formato serve para editar (PUT /api/hospedes/{id}); na edição o backend
// ignora o pacienteId (o paciente da hospedagem não muda).
export type NovoHospede = Omit<
  Hospede,
  'id' | 'pacienteId' | 'tipoTransplante' | 'situacao' | 'situacaoClinica' | 'quarto'
> & {
  pacienteId: string | null
  // Obrigatório para quem está na casa.
  tipoTransplante: TipoTransplante
  situacao: SituacaoClinica
  quarto: NumeroQuarto
}

// GET /api/hospedes/estatisticas (aba "Estatísticas"). Espelha o EstatisticasHospedesDto.
// Origem, idade e tipo contam PACIENTES distintos (quem voltou várias vezes conta uma
// vez); tempo de hospedagem e entradas contam ESTADIAS.
export interface EstatisticasHospedes {
  // Período usado, 'AAAA-MM' (sem filtro: da primeira estadia até o mês atual).
  inicio: string
  fim: string
  estadias: number
  estadiasEncerradas: number
  estadiasEmAndamento: number
  pacientes: number
  // Dias, só das estadias encerradas. null = nenhuma encerrada no período.
  mediaDias: number | null
  medianaDias: number | null
  // Idade na entrada da estadia mais recente. null = ninguém com nascimento preenchido.
  idadeMedia: number | null
  pacientesComIdade: number
  // pacientes = hospedados em algum dia do mês; entradas = estadias que começaram nele.
  porMes: { mes: string; pacientes: number; entradas: number }[]
  porUf: { uf: Uf; pacientes: number }[]
  porCidade: { cidade: string; uf: Uf | null; pacientes: number }[]
  pacientesSemOrigem: number
  porFaixaEtaria: { faixa: string; pacientes: number }[]
  porTipoTransplante: { tipo: TipoTransplante; pacientes: number }[]
  pacientesSemTipo: number
}

// Corpo do POST /api/hospedes/{id}/saida. Espelha o RegistrarSaidaDto.
// null = hoje (o backend decide a data).
export interface RegistrarSaida {
  dataSaida: string | null
}

// Corpo do POST /api/hospedes/historico: estadia que já terminou (sem quarto).
// É o que o "Adicionar hóspede" envia com "Já saiu da casa" marcado.
export type NovaEstadiaHistorico = DadosPaciente & {
  acompanhante: string
  parentesco: string | null
  dataEntrada: string
  dataSaida: string
  situacaoClinica: SituacaoClinica | null
}
