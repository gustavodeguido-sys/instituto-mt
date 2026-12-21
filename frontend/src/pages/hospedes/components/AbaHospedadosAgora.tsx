import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import {
  BedDouble,
  DoorOpen,
  Heart,
  Pencil,
  Search,
  UserPlus,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatarData } from '@/lib/datas'
import { ROTULOS_TIPO_TRANSPLANTE } from '@/lib/hospedes'
import { buscarHospedes, buscarResumoHospedes } from '@/services/HospedesService'
import type {
  FiltroHospedes,
  Hospede,
  ResumoHospedes,
  SituacaoHospede,
} from '@/types/hospedes'
import { situacoes } from '../rotulos'
import { normalizar } from '@/lib/texto'
import { EditarHospedeDialog } from './EditarHospedeDialog'
import { Paginacao } from './Paginacao'
import { RegistrarSaidaDialog } from './RegistrarSaidaDialog'

const ITENS_POR_PAGINA = 8

const filtros: { valor: FiltroHospedes; label: string }[] = [
  { valor: 'todos', label: 'Todos' },
  { valor: 'pre-transplante', label: 'Pré-transplante' },
  { valor: 'pos-transplante', label: 'Pós-transplante' },
  { valor: 'internado-hc', label: 'Internados no HC' },
]

function formatarAtualizacao(data: Date) {
  const dia = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  const hora = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  return `Atualizado em ${dia} às ${hora}`
}

interface AbaHospedadosAgoraProps {
  // Muda quando algo foi cadastrado/alterado (aqui ou no botão do cabeçalho da página):
  // a aba busca tudo de novo.
  versao: number
  // Avisa a página depois de editar ou registrar saída: a saída também muda o Histórico.
  onAlterado: () => void
}

/**
 * Aba "Hospedados agora": cards com a ocupação da casa e a lista de quem está hospedado,
 * com edição e registro de saída por linha.
 */
export function AbaHospedadosAgora({ versao, onAlterado }: AbaHospedadosAgoraProps) {
  // useState: dados vindos da API.
  const [hospedes, setHospedes] = useState<Hospede[]>([])
  const [resumo, setResumo] = useState<ResumoHospedes | null>(null)
  const [atualizadoEm, setAtualizadoEm] = useState<Date | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  // useState: estado da interface (texto da busca, filtro ativo e página da tabela).
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<FiltroHospedes>('todos')
  const [pagina, setPagina] = useState(1)

  // useState: hóspede escolhido nos botões da linha (null = modal fechado).
  const [editado, setEditado] = useState<Hospede | null>(null)
  const [saindo, setSaindo] = useState<Hospede | null>(null)

  // useEffect com [versao]: busca a lista e o resumo em paralelo quando a aba aparece e
  // de novo a cada alteração. `cancelado` descarta a resposta de uma busca antiga.
  useEffect(() => {
    let cancelado = false
    Promise.all([buscarHospedes(), buscarResumoHospedes()])
      .then(([dadosHospedes, dadosResumo]) => {
        if (cancelado) return
        setHospedes(dadosHospedes)
        setResumo(dadosResumo)
        setAtualizadoEm(new Date())
        setErro(null)
      })
      .catch(() => {
        if (!cancelado) setErro('Não foi possível carregar os hóspedes.')
      })
      .finally(() => {
        if (!cancelado) setCarregando(false)
      })
    return () => {
      cancelado = true
    }
  }, [versao])

  // useMemo: conta quantos hóspedes existem em cada filtro (números dos botões).
  // Só recalcula quando a lista de hóspedes muda, não a cada tecla da busca.
  const contagemPorFiltro = useMemo<Record<FiltroHospedes, number>>(() => {
    const contar = (situacao: SituacaoHospede) =>
      hospedes.filter((hospede) => hospede.situacao === situacao).length

    return {
      todos: hospedes.length,
      'pre-transplante': contar('pre-transplante'),
      'pos-transplante': contar('pos-transplante'),
      'internado-hc': contar('internado-hc'),
    }
  }, [hospedes])

  // useMemo: aplica o filtro de situação e a busca por nome/quarto.
  // Recalcula apenas quando a lista, o filtro ou o texto da busca mudam.
  const hospedesFiltrados = useMemo(() => {
    const termo = normalizar(busca.trim())

    return hospedes.filter((hospede) => {
      const passaFiltro = filtro === 'todos' || hospede.situacao === filtro
      const passaBusca =
        termo === '' ||
        normalizar(hospede.paciente).includes(termo) ||
        normalizar(hospede.acompanhante).includes(termo) ||
        hospede.quarto.includes(termo)

      return passaFiltro && passaBusca
    })
  }, [hospedes, filtro, busca])

  const totalPaginas = Math.max(1, Math.ceil(hospedesFiltrados.length / ITENS_POR_PAGINA))
  const paginaAtual = Math.min(pagina, totalPaginas)
  const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA
  const hospedesDaPagina = hospedesFiltrados.slice(inicio, inicio + ITENS_POR_PAGINA)

  // Ao mudar busca ou filtro, volta para a primeira página.
  function handleBusca(event: ChangeEvent<HTMLInputElement>) {
    setBusca(event.target.value)
    setPagina(1)
  }

  function handleFiltro(valor: FiltroHospedes) {
    setFiltro(valor)
    setPagina(1)
  }

  const cards: {
    titulo: string
    valor: number | undefined
    descricao: string
    icone: LucideIcon
  }[] = [
    {
      titulo: 'Hospedados agora',
      valor: resumo?.hospedadosAgora,
      descricao: `Capacidade da casa: ${resumo?.capacidadeTotal ?? 0} vagas`,
      icone: Users,
    },
    {
      titulo: 'Pacientes',
      valor: resumo?.pacientes,
      descricao:
        `${resumo?.preTransplante ?? 0} pré · ${resumo?.posTransplante ?? 0} pós · ` +
        `${resumo?.internadosHc ?? 0} internados no HC`,
      icone: Heart,
    },
    {
      titulo: 'Acompanhantes',
      valor: resumo?.acompanhantes,
      descricao: `${resumo?.acompanhantes ?? 0} acompanhantes`,
      icone: UserPlus,
    },
    {
      titulo: 'Vagas livres',
      valor: resumo?.vagasLivres,
      descricao: `${resumo?.saidasPrevistasSemana ?? 0} saídas previstas esta semana`,
      icone: BedDouble,
    },
  ]

  const temBuscaOuFiltro = busca.trim() !== '' || filtro !== 'todos'

  return (
    <>
      {/* Cards de indicadores */}
      <section className="grid grid-cols-4 gap-[1vw]" aria-label="Indicadores de hospedagem">
        {cards.map(({ titulo, valor, descricao, icone: Icone }) => (
          <article
            key={titulo}
            className="flex flex-col rounded-[1.2vw] bg-white p-[1.4vw] shadow-sm"
          >
            <div className="flex items-start justify-between">
              <h3 className="text-[clamp(12px,0.95vw,15px)] font-medium text-slate-600">
                {titulo}
              </h3>
              <span
                className="flex size-9 items-center justify-center rounded-lg
                  bg-emerald-50 text-emerald-600"
              >
                <Icone className="size-[18px]" aria-hidden="true" />
              </span>
            </div>
            <strong className="strong-text">{valor ?? '—'}</strong>
            <p className="mt-[0.8vh] text-[clamp(10px,0.82vw,13px)] text-slate-500">
              {descricao}
            </p>
          </article>
        ))}
      </section>

      {/* Tabela de hóspedes */}
      <section
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.2vw]
          bg-white shadow-sm"
        aria-labelledby="titulo-lista-hospedes"
      >
        <div className="flex items-center justify-between gap-4 px-[1.4vw] pt-[1.4vh] pb-[1vh]">
          <div>
            <h2
              id="titulo-lista-hospedes"
              className="text-[clamp(14px,1.15vw,20px)] text-slate-900"
            >
              Lista de hóspedes
            </h2>
            <p className="text-[clamp(10px,0.82vw,13px)] text-slate-500">
              {atualizadoEm ? formatarAtualizacao(atualizadoEm) : 'Carregando...'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-[0.4vw]">
            <div className="relative mr-[0.4vw] w-[15vw] min-w-48">
              <Search
                className="pointer-events-none absolute top-1/2 left-2.5 size-3.5
                  -translate-y-1/2 text-slate-400"
              />
              <Input
                type="search"
                value={busca}
                onChange={handleBusca}
                placeholder="Buscar por nome ou quarto"
                aria-label="Buscar hóspede por nome ou quarto"
                className="h-[3.6vh] min-h-7 pl-8 text-[clamp(11px,0.9vw,14px)]"
              />
            </div>
            <div className="flex flex-wrap gap-[0.4vw]" role="group" aria-label="Filtrar por situação">
              {filtros.map(({ valor, label }) => {
                const ativo = filtro === valor
                return (
                  <Button
                    key={valor}
                    type="button"
                    variant="outline"
                    size="xs"
                    onClick={() => handleFiltro(valor)}
                    aria-pressed={ativo}
                    className={`rounded-full px-3 text-[clamp(10px,0.82vw,13px)] ${
                      ativo
                        ? `border-emerald-500 bg-emerald-50 font-bold
                          text-emerald-700 hover:bg-emerald-50`
                        : 'border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50/60'
                    }`}
                  >
                    {label} ({contagemPorFiltro[valor]})
                  </Button>
                )
              })}
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <Table className="text-[clamp(11px,0.9vw,14px)]">
            <TableHeader className="sticky top-0 z-10 bg-slate-50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-[1.4vw] text-[0.9em] uppercase text-slate-500">
                  Paciente
                </TableHead>
                <TableHead className="text-[0.9em] uppercase text-slate-500">Acompanhante</TableHead>
                <TableHead className="text-[0.9em] uppercase text-slate-500">Quarto</TableHead>
                <TableHead className="text-[0.9em] uppercase text-slate-500">Entrada</TableHead>
                <TableHead className="text-[0.9em] uppercase text-slate-500">Situação</TableHead>
                <TableHead className="pr-[1.4vw] text-right text-[0.9em] uppercase text-slate-500">
                  Ações
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {carregando || erro || hospedesDaPagina.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={6} className="h-[26vh] whitespace-normal text-center">
                    <EstadoTabela
                      carregando={carregando}
                      erro={erro}
                      temBuscaOuFiltro={temBuscaOuFiltro}
                    />
                  </TableCell>
                </TableRow>
              ) : (
                hospedesDaPagina.map((hospede) => (
                  <TableRow key={hospede.id}>
                    <TableCell className="pl-[1.4vw]">
                      <p className="font-bold text-slate-800">{hospede.paciente}</p>
                      <p className="text-slate-500">
                        {hospede.tipoTransplante
                          ? ROTULOS_TIPO_TRANSPLANTE[hospede.tipoTransplante]
                          : 'Tipo não informado'}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="text-slate-800">{hospede.acompanhante}</p>
                      <p className="text-slate-500">{hospede.parentesco ?? '—'}</p>
                    </TableCell>
                    <TableCell className="text-slate-700">{hospede.quarto}</TableCell>
                    <TableCell className="text-slate-700">
                      {formatarData(hospede.dataEntrada)}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[0.9em] font-medium
                          ${situacoes[hospede.situacao].className}`}
                      >
                        {situacoes[hospede.situacao].label}
                      </span>
                    </TableCell>
                    <TableCell className="pr-[1.4vw]">
                      <div className="flex justify-end gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-xs"
                          onClick={() => setEditado(hospede)}
                          aria-label={`Editar ${hospede.paciente}`}
                          title="Editar"
                        >
                          <Pencil />
                        </Button>
                        {/* Registra a saída (check-out) em vez de apagar: a estadia
                            vai para a aba Histórico e continua nos relatórios. */}
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon-xs"
                          onClick={() => setSaindo(hospede)}
                          aria-label={`Registrar saída de ${hospede.paciente}`}
                          title="Registrar saída"
                        >
                          <DoorOpen />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Rodapé: contagem e paginação */}
        <footer
          className="flex items-center justify-between border-t px-[1.4vw] py-[0.8vh]
            text-[clamp(10px,0.82vw,13px)] text-slate-500"
        >
          <span>
            Mostrando {hospedesDaPagina.length} de {hospedesFiltrados.length} pacientes
          </span>
          <Paginacao pagina={paginaAtual} totalPaginas={totalPaginas} onMudar={setPagina} />
        </footer>
      </section>

      <EditarHospedeDialog
        hospede={editado}
        onFechar={() => setEditado(null)}
        onSalvo={onAlterado}
      />
      <RegistrarSaidaDialog
        hospede={saindo}
        onFechar={() => setSaindo(null)}
        onConcluida={onAlterado}
      />
    </>
  )
}

// Conteúdo mostrado no lugar das linhas: carregando, erro ou lista vazia.
function EstadoTabela({
  carregando,
  erro,
  temBuscaOuFiltro,
}: {
  carregando: boolean
  erro: string | null
  temBuscaOuFiltro: boolean
}) {
  if (carregando) return <p className="text-slate-500">Carregando hóspedes...</p>
  if (erro) return <p role="alert" className="text-red-600">{erro}</p>

  return (
    <div className="flex flex-col items-center gap-2">
      <span
        className="flex size-10 items-center justify-center rounded-full
          bg-emerald-50 text-emerald-600"
      >
        <UsersRound className="size-5" aria-hidden="true" />
      </span>
      <p className="font-bold text-slate-800">
        {temBuscaOuFiltro ? 'Nenhum hóspede encontrado' : 'Ninguém hospedado agora'}
      </p>
      <p className="text-slate-500">
        {temBuscaOuFiltro
          ? 'Tente buscar por outro nome, quarto ou filtro.'
          : 'Clique em "Adicionar hóspede" para registrar uma entrada.'}
      </p>
    </div>
  )
}
