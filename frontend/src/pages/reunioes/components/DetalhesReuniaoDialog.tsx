import { CalendarDays, Clock, MapPin, Monitor, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Reuniao } from '@/types/reunioes'
import { ROTULOS_FORMATO, contagemRegressiva, iniciais, partesDaData } from '../utils'

interface DetalhesReuniaoDialogProps {
  // Reunião exibida; null = modal fechado (a página guarda qual foi escolhida).
  reuniao: Reuniao | null
  onFechar: () => void
  onEditar: (reuniao: Reuniao) => void
}

// Modal só de leitura com tudo o que o card resume: data completa, local/link,
// todos os participantes (o card mostra no máximo 4) e a pauta inteira.
export function DetalhesReuniaoDialog({ reuniao, onFechar, onEditar }: DetalhesReuniaoDialogProps) {
  return (
    <Dialog open={reuniao !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        {reuniao && <Conteudo reuniao={reuniao} onEditar={onEditar} />}
      </DialogContent>
    </Dialog>
  )
}

function Conteudo({ reuniao, onEditar }: { reuniao: Reuniao; onEditar: (r: Reuniao) => void }) {
  const { dia, semana, mes } = partesDaData(reuniao.data)
  // Reunião online costuma ter um link no "local": se for, vira link clicável.
  const ehLink = /^https?:\/\//i.test(reuniao.local)

  return (
    <>
      <DialogHeader>
        <p className="text-xs font-bold uppercase tracking-wide text-emerald-600">
          {ROTULOS_FORMATO[reuniao.formato]} · {contagemRegressiva(reuniao.data)}
        </p>
        <DialogTitle className="text-lg font-bold">{reuniao.titulo}</DialogTitle>
      </DialogHeader>

      <ul className="mt-2 flex flex-col gap-1.5 text-sm text-slate-700">
        <li className="flex items-center gap-2">
          <CalendarDays className="size-4 text-emerald-600" aria-hidden="true" />
          {semana}, {dia} de {mes}
        </li>
        <li className="flex items-center gap-2">
          <Clock className="size-4 text-emerald-600" aria-hidden="true" />
          {reuniao.horaInicio} – {reuniao.horaFim}
        </li>
        <li className="flex min-w-0 items-center gap-2">
          {reuniao.formato === 'online' ? (
            <Monitor className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
          ) : (
            <MapPin className="size-4 shrink-0 text-emerald-600" aria-hidden="true" />
          )}
          {ehLink ? (
            // rel="noopener noreferrer": a aba nova não ganha acesso a esta página.
            <a
              href={reuniao.local}
              target="_blank"
              rel="noopener noreferrer"
              className="truncate text-blue-600 underline-offset-2 hover:underline"
            >
              {reuniao.local}
            </a>
          ) : (
            <span className="truncate">{reuniao.local}</span>
          )}
        </li>
      </ul>

      <section className="mt-4">
        <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
          <Users className="size-3.5" aria-hidden="true" />
          Participantes ({reuniao.participantes.length})
        </h3>
        {reuniao.participantes.length === 0 ? (
          <p className="mt-1 text-sm text-slate-500">Nenhum participante adicionado.</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-2">
            {reuniao.participantes.map((p) => (
              <li
                key={p.id}
                className="flex items-center gap-1.5 rounded-full bg-slate-100 py-0.5 pr-2.5 pl-0.5 text-sm text-slate-700"
              >
                <span className="flex size-6 items-center justify-center rounded-full bg-teal-500 text-[10px] font-bold text-white">
                  {iniciais(p.nome)}
                </span>
                {p.nome}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-4">
        <h3 className="text-xs font-bold uppercase text-slate-500">Pauta</h3>
        {reuniao.pauta.length === 0 ? (
          <p className="mt-1 text-sm text-slate-500">Nenhum item de pauta. Use "Editar" para incluir.</p>
        ) : (
          <ol className="mt-1 list-decimal space-y-0.5 pl-5 text-sm text-slate-700 marker:text-emerald-600">
            {reuniao.pauta.map((item, i) => (
              // índice na key: itens de pauta podem se repetir e não têm id próprio.
              <li key={i}>{item}</li>
            ))}
          </ol>
        )}
      </section>

      <DialogFooter className="mt-6">
        <DialogClose render={<Button type="button" variant="outline" />}>Fechar</DialogClose>
        <Button type="button" onClick={() => onEditar(reuniao)}>
          Editar reunião
        </Button>
      </DialogFooter>
    </>
  )
}
