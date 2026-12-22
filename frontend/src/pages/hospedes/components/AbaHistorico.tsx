import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { History, Pencil, Search, Trash2 } from 'lucide-react'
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
import { lerSessao } from '@/services/AuthService'
import { buscarHistorico } from '@/services/HospedesService'
import type { EstadiaHistorico } from '@/types/hospedes'
import { situacoes } from '../rotulos'
import { normalizar } from '@/lib/texto'
import { formatarDias, formatarOrigem, pendenciasDaEstadia } from '../utils'
import { EditarHistoricoDialog } from './EditarHistoricoDialog'
import { ExcluirEstadiaDialog } from './ExcluirEstadiaDialog'
import { Paginacao } from './Paginacao'

const ITENS_POR_PAGINA = 10

type FiltroHistorico = 'todas' | 'pendentes'

interface AbaHistoricoProps {
  // Muda quando algo foi alterado (ex.: uma saída registrada na outra aba): busca de novo.
  versao: number
  onAlterado: () => void
}

/**
 * Aba "Histórico": estadias encerradas, incluindo as importadas da planilha de
 * hospedagem. Serve para consultar quem já passou pela casa e para completar os dados
 * que as estatísticas usam (nascimento, origem, tipo de transplante, situação).
 */
export function AbaHistorico({ versao, onAlterado }: AbaHistoricoProps) {
  const [estadias, setEstadias] = useState<EstadiaHistorico[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState<FiltroHistorico>('todas')
  const [pagina, setPagina] = useState(1)
  const [editada, setEditada] = useState<EstadiaHistorico | null>(null)
  const [excluida, setExcluida] = useState<EstadiaHistorico | null>(null)
  // Excluir é só de administrador: o perfil decide se o botão aparece; quem protege
  // de verdade é o backend (403).
  const ehAdmin = lerSessao()?.perfil === 'admin'

  // Mesmo padrão das outras telas: busca ao aparecer e a cada nova versão; `cancelado`
  // descarta a resposta de uma busca antiga que chegue depois da nova.
  useEffect(() => {
    let cancelado = false
    buscarHistorico()
      .then((dados) => {
        if (cancelado) return
        setEstadias(dados)
        setErro(null)
      })
      .catch(() => {
        if (!cancelado) setErro('Não foi possível carregar o histórico de hospedagens.')
      })
      .finally(() => {
        if (!cancelado) setCarregando(false)
      })
    return () => {
      cancelado = true
    }
  }, [versao])

  // useMemo: números do cabeçalho e dos filtros. Só recalculam quando a lista muda.
  const totais = useMemo(() => {
    // Map pacienteId → nº de estadias: o modal de edição avisa que os dados do paciente
    // valem para todas elas.
    const estadiasPorPaciente = new Map<string, number>()
    for (const e of estadias) {
      estadiasPorPaciente.set(e.pacienteId, (estadiasPorPaciente.get(e.pacienteId) ?? 0) + 1)
    }
    return {
      estadiasPorPaciente,
      pacientes: estadiasPorPaciente.size,
      pendentes: estadias.filter((e) => pendenciasDaEstadia(e).length > 0).length,
    }
  }, [estadias])

  // useMemo: filtro de pendências + busca por paciente, acompanhante ou cidade.
  const filtradas = useMemo(() => {
    const termo = normalizar(busca.trim())
    return estadias.filter((e) => {
      const passaFiltro = filtro === 'todas' || pendenciasDaEstadia(e).length > 0
      const passaBusca =
        termo === '' ||
        normalizar(e.paciente).includes(termo) ||
        normalizar(e.acompanhante).includes(termo) ||
        normalizar(e.cidade ?? '').includes(termo)
      return passaFiltro && passaBusca
    })
  }, [estadias, filtro, busca])

  const totalPaginas = Math.max(1, Math.ceil(filtradas.length / ITENS_POR_PAGINA))
  const paginaAtual = Math.min(pagina, totalPaginas)
  const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA
  const daPagina = filtradas.slice(inicio, inicio + ITENS_POR_PAGINA)

  function handleBusca(event: ChangeEvent<HTMLInputElement>) {
    setBusca(event.target.value)
    setPagina(1)
  }

  function handleFiltro(valor: FiltroHistorico) {
    setFiltro(valor)
    setPagina(1)
  }

  const filtros: { valor: FiltroHistorico; label: string; total: number }[] = [
    { valor: 'todas', label: 'Todas', total: estadias.length },
    { valor: 'pendentes', label: 'Com dados pendentes', total: totais.pendentes },
  ]

  return (
    <section
      className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.2vw] bg-white shadow-sm"
      aria-labelledby="titulo-historico"
    >
      <div className="flex items-center justify-between gap-4 px-[1.4vw] pt-[1.4vh] pb-[1vh]">
        <div>
          <h2 id="titulo-historico" className="text-[clamp(14px,1.15vw,20px)] text-slate-900">
            Estadias encerradas
          </h2>
          <p className="text-[clamp(10px,0.82vw,13px)] text-slate-500">
            {carregando
              ? 'Carregando...'
              : `${estadias.length} estadias de ${totais.pacientes} pacientes`}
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
              placeholder="Buscar por nome ou cidade"
              aria-label="Buscar no histórico por paciente, acompanhante ou cidade"
              className="h-[3.6vh] min-h-7 pl-8 text-[clamp(11px,0.9vw,14px)]"
            />
          </div>
          <div className="flex gap-[0.4vw]" role="group" aria-label="Filtrar estadias">
            {filtros.map(({ valor, label, total }) => {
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
                      ? 'border-emerald-500 bg-emerald-50 font-bold text-emerald-700 hover:bg-emerald-50'
                      : 'border-emerald-200 bg-white text-slate-700 hover:bg-emerald-50/60'
                  }`}
                >
                  {label} ({total})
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
              <TableHead className="text-[0.9em] uppercase text-slate-500">Origem</TableHead>
              <TableHead className="text-[0.9em] uppercase text-slate-500">Período</TableHead>
              <TableHead className="text-[0.9em] uppercase text-slate-500">Situação</TableHead>
              <TableHead className="text-[0.9em] uppercase text-slate-500">Dados</TableHead>
              <TableHead className="pr-[1.4vw] text-right text-[0.9em] uppercase text-slate-500">
                Ações
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {carregando || erro || daPagina.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={7} className="h-[30vh] whitespace-normal text-center">
                  <EstadoHistorico
                    carregando={carregando}
                    erro={erro}
                    temBuscaOuFiltro={busca.trim() !== '' || filtro !== 'todas'}
                  />
                </TableCell>
              </TableRow>
            ) : (
              daPagina.map((estadia) => {
                const origem = formatarOrigem(estadia.cidade, estadia.uf)
                const pendencias = pendenciasDaEstadia(estadia)
                return (
                  <TableRow key={estadia.id}>
                    <TableCell className="pl-[1.4vw]">
                      <p className="font-bold text-slate-800">{estadia.paciente}</p>
                      <p className="text-slate-500">
                        {estadia.tipoTransplante ? (
                          ROTULOS_TIPO_TRANSPLANTE[estadia.tipoTransplante]
                        ) : (
                          <NaoInformado>tipo não informado</NaoInformado>
                        )}
                      </p>
                    </TableCell>
                    <TableCell className="text-slate-800">{estadia.acompanhante}</TableCell>
                    <TableCell className="text-slate-700">
                      {origem ?? <NaoInformado>não informada</NaoInformado>}
                    </TableCell>
                    <TableCell>
                      <p className="text-slate-700">
                        {formatarData(estadia.dataEntrada)} a {formatarData(estadia.dataSaida)}
                      </p>
                      <p className="text-slate-500">{formatarDias(estadia.dias)}</p>
                    </TableCell>
                    <TableCell>
                      {estadia.situacaoClinica ? (
                        <span
                          className={`rounded-md px-2 py-0.5 text-[0.9em] font-medium
                            ${situacoes[estadia.situacaoClinica].className}`}
                        >
                          {situacoes[estadia.situacaoClinica].label}
                        </span>
                      ) : (
                        <NaoInformado>não informada</NaoInformado>
                      )}
                    </TableCell>
                    <TableCell>
                      {pendencias.length === 0 ? (
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[0.9em] font-medium text-emerald-700">
                          Completos
                        </span>
                      ) : (
                        <span
                          className="rounded-md bg-amber-50 px-2 py-0.5 text-[0.9em] font-medium text-amber-700"
                          title={`Falta: ${pendencias.join(', ')}`}
                        >
                          {pendencias.length === 1 ? '1 pendência' : `${pendencias.length} pendências`}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="pr-[1.4vw]">
                      <div className="flex justify-end gap-1">
                        {ehAdmin && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            onClick={() => setExcluida(estadia)}
                            aria-label={`Excluir estadia de ${estadia.paciente}`}
                            title="Excluir estadia (lançada por engano)"
                            className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 />
                          </Button>
                        )}
                        <Button
                          type="button"
                          variant="outline"
                          size="icon-xs"
                          onClick={() => setEditada(estadia)}
                          aria-label={`Editar estadia de ${estadia.paciente}`}
                          title="Editar estadia (dados e datas)"
                        >
                          <Pencil />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </div>

      <footer
        className="flex items-center justify-between border-t px-[1.4vw] py-[0.8vh]
          text-[clamp(10px,0.82vw,13px)] text-slate-500"
      >
        <span>
          Mostrando {daPagina.length} de {filtradas.length} estadias
        </span>
        <Paginacao pagina={paginaAtual} totalPaginas={totalPaginas} onMudar={setPagina} />
      </footer>

      <EditarHistoricoDialog
        estadia={editada}
        estadiasDoPaciente={editada ? (totais.estadiasPorPaciente.get(editada.pacienteId) ?? 1) : 1}
        onFechar={() => setEditada(null)}
        onSalvo={onAlterado}
      />
      <ExcluirEstadiaDialog
        estadia={excluida}
        onFechar={() => setExcluida(null)}
        onExcluida={onAlterado}
      />
    </section>
  )
}

// Texto discreto para dado que falta: deixa claro que é ausência, não um valor.
function NaoInformado({ children }: { children: string }) {
  return <span className="text-slate-400 italic">{children}</span>
}

function EstadoHistorico({
  carregando,
  erro,
  temBuscaOuFiltro,
}: {
  carregando: boolean
  erro: string | null
  temBuscaOuFiltro: boolean
}) {
  if (carregando) return <p className="text-slate-500">Carregando histórico...</p>
  if (erro) return <p role="alert" className="text-red-600">{erro}</p>

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="flex size-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <History className="size-5" aria-hidden="true" />
      </span>
      <p className="font-bold text-slate-800">
        {temBuscaOuFiltro ? 'Nenhuma estadia encontrada' : 'Nenhuma estadia encerrada ainda'}
      </p>
      <p className="text-slate-500">
        {temBuscaOuFiltro
          ? 'Tente outro nome ou cidade, ou volte para "Todas".'
          : 'Elas aparecem aqui quando a saída é registrada em "Hospedados agora", ou em "Adicionar hóspede" com "Já saiu da casa" marcado.'}
      </p>
    </div>
  )
}
