import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { CalendarClock, ChartNoAxesColumn, Cake, MapPin, UsersRound, type LucideIcon } from 'lucide-react'
import { EstadoVazio } from '@/components/EstadoVazio'
import { Button } from '@/components/ui/button'
import { ROTULOS_TIPO_TRANSPLANTE } from '@/lib/hospedes'
import { mesAtual, nomeDoMes, ultimosMeses } from '@/lib/mes'
import { buscarEstatisticas } from '@/services/HospedesService'
import type { EstatisticasHospedes } from '@/types/hospedes'
import { GraficoPacientesPorMes } from './GraficoPacientesPorMes'
import { ListaRanking } from './ListaRanking'

type Periodo = 'tudo' | '12m' | 'ano'

const periodos: { valor: Periodo; label: string }[] = [
  { valor: 'tudo', label: 'Todo o período' },
  { valor: '12m', label: 'Últimos 12 meses' },
  { valor: 'ano', label: 'Este ano' },
]

// Período escolhido → meses 'AAAA-MM' enviados à API. "Todo o período" não manda nada:
// o backend começa na primeira estadia registrada.
function mesesDoPeriodo(periodo: Periodo): { inicio?: string; fim?: string } {
  const atual = mesAtual()
  if (periodo === '12m') return { inicio: ultimosMeses(12).at(-1), fim: atual }
  if (periodo === 'ano') return { inicio: `${atual.slice(0, 4)}-01`, fim: atual }
  return {}
}

function lerPeriodo(valor: string | null): Periodo {
  return valor === '12m' || valor === 'ano' ? valor : 'tudo'
}

// 12,5 / 30 (no máximo uma casa decimal, no formato brasileiro).
function numero(valor: number) {
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })
}

/**
 * Aba "Estatísticas": tempo de hospedagem, pacientes por mês, origem, idade e tipo de
 * transplante, a partir de todas as estadias (as em andamento e o histórico).
 */
export function AbaEstatisticas({ versao }: { versao: number }) {
  // O período fica na URL (?aba=estatisticas&periodo=12m), junto com a aba.
  const [params, setParams] = useSearchParams()
  const periodo = lerPeriodo(params.get('periodo'))

  const [dados, setDados] = useState<EstatisticasHospedes | null>(null)
  const [atualizando, setAtualizando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let cancelado = false
    const { inicio, fim } = mesesDoPeriodo(periodo)
    buscarEstatisticas(inicio, fim)
      .then((r) => {
        if (cancelado) return
        setDados(r)
        setErro(null)
      })
      .catch(() => {
        if (!cancelado) setErro('Não foi possível carregar as estatísticas.')
      })
      .finally(() => {
        if (!cancelado) setAtualizando(false)
      })
    return () => {
      cancelado = true
    }
  }, [periodo, versao])

  function trocarPeriodo(valor: Periodo) {
    if (valor === periodo) return
    // Ao trocar, os números antigos ficam na tela (esmaecidos) até os novos chegarem,
    // em vez de piscar um "carregando" e fazer a página pular.
    setAtualizando(true)
    const novos = new URLSearchParams(params)
    if (valor === 'tudo') novos.delete('periodo')
    else novos.set('periodo', valor)
    setParams(novos, { replace: true })
  }

  return (
    <div className="flex flex-col gap-[1.6vh]">
      {/* Filtro de período: uma linha só, acima de tudo o que ele afeta. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-[0.4vw]" role="group" aria-label="Período das estatísticas">
          {periodos.map(({ valor, label }) => {
            const ativo = periodo === valor
            return (
              <Button
                key={valor}
                type="button"
                variant="outline"
                size="xs"
                onClick={() => trocarPeriodo(valor)}
                aria-pressed={ativo}
                className={`rounded-full bg-white px-3 text-[clamp(10px,0.82vw,13px)] ${
                  ativo
                    ? 'border-emerald-500 bg-emerald-50 font-bold text-emerald-700 hover:bg-emerald-50'
                    : 'border-emerald-200 text-slate-700 hover:bg-emerald-50/60'
                }`}
              >
                {label}
              </Button>
            )
          })}
        </div>
        {dados && (
          <p className="text-[clamp(10px,0.82vw,13px)] text-slate-500">
            {nomeDoMes(dados.inicio)} a {nomeDoMes(dados.fim).toLowerCase()}
          </p>
        )}
      </div>

      {erro && (
        <p role="alert" className="rounded-[1.2vw] bg-white p-[1.4vw] text-red-600 shadow-sm">
          {erro}
        </p>
      )}

      {!dados && !erro && (
        <p className="rounded-[1.2vw] bg-white p-[1.4vw] text-center text-slate-500 shadow-sm">
          Carregando estatísticas...
        </p>
      )}

      {dados && dados.estadias === 0 && (
        <div className="rounded-[1.2vw] bg-white p-[3vw] text-[clamp(11px,0.9vw,14px)] shadow-sm">
          <EstadoVazio
            icone={ChartNoAxesColumn}
            titulo="Nenhuma estadia neste período"
            descricao="Escolha outro período, ou registre estadias em Hospedados agora ou no Histórico."
          />
        </div>
      )}

      {dados && dados.estadias > 0 && (
        // aria-busy + opacidade: enquanto o novo período carrega, o anterior fica visível.
        <div
          className={`flex flex-col gap-[1.6vh] transition-opacity ${atualizando ? 'opacity-60' : ''}`}
          aria-busy={atualizando}
        >
          <Indicadores dados={dados} />
          <GraficoPacientesPorMes meses={dados.porMes} />

          <div className="grid grid-cols-2 gap-[1vw]">
            <ListaRanking
              id="titulo-por-uf"
              titulo="Origem por estado"
              itens={dados.porUf.map((u) => ({ chave: u.uf, label: u.uf, valor: u.pacientes }))}
              rodape={semInformacao(dados.pacientesSemOrigem, 'estado')}
              vazio="Nenhum paciente com estado preenchido."
            />
            <ListaRanking
              id="titulo-por-cidade"
              titulo="Principais cidades"
              itens={dados.porCidade.map((c) => ({
                chave: `${c.cidade}|${c.uf ?? ''}`,
                label: c.uf ? `${c.cidade} - ${c.uf}` : c.cidade,
                valor: c.pacientes,
              }))}
              maximoItens={8}
              vazio="Nenhum paciente com cidade preenchida."
            />
            <ListaRanking
              id="titulo-por-idade"
              titulo="Faixa etária"
              // Ninguém com nascimento: lista vazia (mostra a orientação, não 5 barras zeradas).
              itens={
                dados.pacientesComIdade === 0
                  ? []
                  : dados.porFaixaEtaria.map((f) => ({
                      chave: f.faixa,
                      label: `${f.faixa} anos`,
                      valor: f.pacientes,
                    }))
              }
              rodape={semInformacao(dados.pacientes - dados.pacientesComIdade, 'data de nascimento')}
              vazio="Nenhum paciente com data de nascimento. Complete na aba Histórico."
            />
            <ListaRanking
              id="titulo-por-tipo"
              titulo="Tipo de transplante"
              itens={dados.porTipoTransplante.map((t) => ({
                chave: t.tipo,
                label: ROTULOS_TIPO_TRANSPLANTE[t.tipo],
                valor: t.pacientes,
              }))}
              rodape={semInformacao(dados.pacientesSemTipo, 'tipo de transplante')}
              vazio="Nenhum paciente com tipo de transplante preenchido."
            />
          </div>
        </div>
      )}
    </div>
  )
}

// "3 pacientes sem estado (complete na aba Histórico)." — ou nada, se todos têm.
function semInformacao(quantidade: number, campo: string) {
  if (quantidade <= 0) return undefined
  return `${quantidade} ${quantidade === 1 ? 'paciente' : 'pacientes'} sem ${campo} (complete na aba Histórico).`
}

// Os 4 números do topo: valores em destaque, sem gráfico (o número é o gráfico).
function Indicadores({ dados }: { dados: EstatisticasHospedes }) {
  const principalUf = dados.porUf[0]
  const cards: { titulo: string; valor: string; descricao: string; icone: LucideIcon }[] = [
    {
      titulo: 'Tempo médio de hospedagem',
      valor: dados.mediaDias === null ? '—' : `${numero(dados.mediaDias)} dias`,
      descricao:
        dados.medianaDias === null
          ? 'Nenhuma estadia encerrada no período'
          : `Metade dura até ${numero(dados.medianaDias)} dias · ${dados.estadiasEncerradas} estadias encerradas`,
      icone: CalendarClock,
    },
    {
      titulo: 'Pacientes atendidos',
      valor: String(dados.pacientes),
      descricao: `${dados.estadias} estadias · ${dados.estadiasEmAndamento} em andamento`,
      icone: UsersRound,
    },
    {
      titulo: 'Idade média',
      valor: dados.idadeMedia === null ? '—' : `${numero(dados.idadeMedia)} anos`,
      descricao:
        dados.pacientesComIdade === 0
          ? 'Preencha as datas de nascimento no Histórico'
          : `Com base em ${dados.pacientesComIdade} de ${dados.pacientes} pacientes`,
      icone: Cake,
    },
    {
      titulo: 'Estado com mais pacientes',
      valor: principalUf ? principalUf.uf : '—',
      descricao: principalUf
        ? `${principalUf.pacientes} de ${dados.pacientes} pacientes · ${dados.porUf.length} estados no total`
        : 'Preencha a origem dos pacientes no Histórico',
      icone: MapPin,
    },
  ]

  return (
    <section className="grid grid-cols-4 gap-[1vw]" aria-label="Indicadores do período">
      {cards.map(({ titulo, valor, descricao, icone: Icone }) => (
        <article key={titulo} className="flex flex-col rounded-[1.2vw] bg-white p-[1.4vw] shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <h3 className="text-[clamp(12px,0.95vw,15px)] font-medium text-slate-600">{titulo}</h3>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Icone className="size-[18px]" aria-hidden="true" />
            </span>
          </div>
          <strong className="strong-text">{valor}</strong>
          <p className="mt-[0.8vh] text-[clamp(10px,0.82vw,13px)] text-slate-500">{descricao}</p>
        </article>
      ))}
    </section>
  )
}
