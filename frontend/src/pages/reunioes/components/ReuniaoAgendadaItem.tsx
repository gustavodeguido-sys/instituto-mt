import { Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { Reuniao } from '@/types/reunioes'
import { ROTULOS_FORMATO, contagemRegressiva, partesDaData } from '../utils'

interface ReuniaoAgendadaItemProps {
  reuniao: Reuniao
  onVerDetalhes: (reuniao: Reuniao) => void
  onEditar: (reuniao: Reuniao) => void
}

// Linha compacta para as reuniões agendadas depois da próxima (a próxima ganha o
// card grande). Mesmo visual de ReuniaoPassadaItem, para as listas combinarem.
export function ReuniaoAgendadaItem({ reuniao, onVerDetalhes, onEditar }: ReuniaoAgendadaItemProps) {
  const { dia, mesCurto } = partesDaData(reuniao.data)

  return (
    <li className="flex items-center gap-[1vw] rounded-[1vw] bg-white px-[1.4vw] py-[1.2vh] shadow-sm">
      <div
        className="flex size-11 flex-none flex-col items-center justify-center rounded-lg
          bg-blue-50 uppercase text-blue-700"
      >
        <span className="text-base font-bold leading-none">{dia}</span>
        <span className="text-[9px]">{mesCurto}</span>
      </div>

      <div className="min-w-0 flex-1">
        <h3 className="truncate text-[clamp(12px,1vw,16px)] font-bold text-slate-900">
          {reuniao.titulo}
        </h3>
        <p className="truncate text-[clamp(10px,0.82vw,13px)] text-slate-500">
          {reuniao.horaInicio} – {reuniao.horaFim} · {ROTULOS_FORMATO[reuniao.formato]} · {reuniao.local}
        </p>
      </div>

      <span
        className="rounded-md bg-blue-50 px-2 py-0.5 text-[clamp(10px,0.76vw,12px)] font-medium
          text-blue-700"
      >
        {contagemRegressiva(reuniao.data)}
      </span>
      <Button
        type="button"
        variant="link"
        size="xs"
        onClick={() => onVerDetalhes(reuniao)}
        className="text-blue-600"
      >
        Ver detalhes
      </Button>
      <Button
        type="button"
        variant="outline"
        size="icon-xs"
        onClick={() => onEditar(reuniao)}
        aria-label={`Editar ${reuniao.titulo}`}
      >
        <Pencil />
      </Button>
    </li>
  )
}
