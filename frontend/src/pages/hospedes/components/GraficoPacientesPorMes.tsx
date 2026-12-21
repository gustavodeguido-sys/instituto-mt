import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from 'recharts'
import { BarChart3, Table2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  ChartContainer,
  ChartTooltip,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { mesCurtoComAno, nomeDoMes } from '@/lib/mes'
import type { EstatisticasHospedes } from '@/types/hospedes'

// Uma série só: uma cor só (emerald-600, o acento do sistema, com contraste suficiente
// sobre o branco). O ChartContainer cria a variável --color-pacientes.
const config = {
  pacientes: { label: 'Pacientes hospedados', color: '#059669' },
} satisfies ChartConfig

type Mes = EstatisticasHospedes['porMes'][number]

/**
 * "Pacientes hospedados por mês": quantos pacientes diferentes passaram ao menos um dia
 * na casa em cada mês. Só o mês de pico recebe o número em cima da barra (número em
 * todas as barras vira ruído); o resto aparece no tooltip e na visão em tabela.
 */
export function GraficoPacientesPorMes({ meses }: { meses: Mes[] }) {
  // Alterna entre gráfico e tabela: a tabela é a versão acessível do mesmo dado.
  const [verTabela, setVerTabela] = useState(false)

  const pico = meses.reduce<Mes | null>(
    (maior, m) => (maior === null || m.pacientes > maior.pacientes ? m : maior),
    null,
  )

  return (
    <section
      className="flex flex-col rounded-[1.2vw] bg-white p-[1.4vw] shadow-sm"
      aria-labelledby="titulo-por-mes"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 id="titulo-por-mes" className="text-[clamp(14px,1.15vw,20px)] text-slate-900">
            Pacientes hospedados por mês
          </h2>
          <p className="text-[clamp(10px,0.82vw,13px)] text-slate-500">
            {pico && pico.pacientes > 0
              ? `Mês com mais pacientes: ${nomeDoMes(pico.mes).toLowerCase()} (${pico.pacientes})`
              : 'Nenhum paciente hospedado no período'}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="xs"
          onClick={() => setVerTabela((v) => !v)}
          aria-pressed={verTabela}
        >
          {verTabela ? <BarChart3 /> : <Table2 />}
          {verTabela ? 'Ver gráfico' : 'Ver tabela'}
        </Button>
      </div>

      {verTabela ? (
        <div className="mt-[1vh] max-h-[30vh] overflow-y-auto">
          <Table className="text-[clamp(11px,0.9vw,14px)]">
            <TableHeader className="sticky top-0 bg-slate-50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="text-[0.9em] uppercase text-slate-500">Mês</TableHead>
                <TableHead className="text-right text-[0.9em] uppercase text-slate-500">
                  Pacientes hospedados
                </TableHead>
                <TableHead className="text-right text-[0.9em] uppercase text-slate-500">
                  Entradas no mês
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {meses.map((m) => (
                <TableRow key={m.mes}>
                  <TableCell>{nomeDoMes(m.mes)}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.pacientes}</TableCell>
                  <TableCell className="text-right tabular-nums">{m.entradas}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : (
        // Altura inclui a faixa do eixo X (senão os rótulos dos meses seriam cortados).
        <ChartContainer config={config} className="mt-[1vh] aspect-auto h-[30vh] min-h-48 w-full">
          <BarChart data={meses} margin={{ top: 20, right: 4, left: 4, bottom: 0 }}>
            {/* Grade só horizontal, linha fina e clara: referência sem competir com as barras. */}
            <CartesianGrid vertical={false} stroke="#e2e8f0" />
            <XAxis
              dataKey="mes"
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              tickFormatter={(mes: string) => mesCurtoComAno(mes)}
              tick={{ fill: '#64748b', fontSize: 11 }}
            />
            <YAxis
              allowDecimals={false}
              tickLine={false}
              axisLine={false}
              width={24}
              tick={{ fill: '#64748b', fontSize: 11 }}
            />
            <ChartTooltip cursor={{ fill: '#f1f5f9' }} content={<DicaMes />} />
            <Bar
              dataKey="pacientes"
              fill="var(--color-pacientes)"
              // Pontas arredondadas só no topo; a base fica reta, presa ao eixo.
              radius={[4, 4, 0, 0]}
              maxBarSize={28}
            >
              {/* Número só no mês de pico. */}
              <LabelList
                dataKey="pacientes"
                position="top"
                content={({ x, y, width, value, index }) =>
                  pico && meses[Number(index)]?.mes === pico.mes && pico.pacientes > 0 ? (
                    <text
                      x={Number(x) + Number(width) / 2}
                      y={Number(y) - 6}
                      textAnchor="middle"
                      fontSize={12}
                      fontWeight={700}
                      style={{ fill: '#0f172a' }}
                    >
                      {String(value)}
                    </text>
                  ) : null
                }
              />
            </Bar>
          </BarChart>
        </ChartContainer>
      )}
    </section>
  )
}

// Tooltip de um mês: nome completo, pacientes hospedados e entradas.
function DicaMes({
  active,
  payload,
}: {
  active?: boolean
  payload?: { payload?: Mes }[]
}) {
  const mes = payload?.[0]?.payload
  if (!active || !mes) return null
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="mb-1 font-bold text-slate-900">{nomeDoMes(mes.mes)}</p>
      <p className="text-slate-600">
        <strong className="text-slate-900">{mes.pacientes}</strong>{' '}
        {mes.pacientes === 1 ? 'paciente hospedado' : 'pacientes hospedados'}
      </p>
      <p className="text-slate-600">
        <strong className="text-slate-900">{mes.entradas}</strong>{' '}
        {mes.entradas === 1 ? 'entrada no mês' : 'entradas no mês'}
      </p>
    </div>
  )
}
