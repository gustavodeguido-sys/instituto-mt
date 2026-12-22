import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { formatarData } from '@/lib/datas'
import { excluirEstadiaHistorico } from '@/services/HospedesService'
import type { EstadiaHistorico } from '@/types/hospedes'

interface ExcluirEstadiaDialogProps {
  // Estadia escolhida na tabela; null = confirmação fechada.
  estadia: EstadiaHistorico | null
  onFechar: () => void
  onExcluida?: () => void
}

// Confirmação antes de excluir uma estadia lançada por engano. AlertDialog: não fecha
// ao clicar fora, e o texto deixa claro que não tem volta (diferente da saída).
export function ExcluirEstadiaDialog({ estadia, onFechar, onExcluida }: ExcluirEstadiaDialogProps) {
  const [excluindo, setExcluindo] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  function fechar() {
    setErro(null)
    onFechar()
  }

  async function handleConfirmar() {
    if (!estadia) return
    setExcluindo(true)
    setErro(null)
    try {
      await excluirEstadiaHistorico(estadia.id)
      toast.success('Estadia excluída.')
      onExcluida?.()
      fechar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível excluir a estadia.')
    } finally {
      setExcluindo(false)
    }
  }

  return (
    <AlertDialog open={estadia !== null} onOpenChange={(aberto) => !aberto && fechar()}>
      {/* bg-white: o index.css não define a cor --popover que o componente usa. */}
      <AlertDialogContent className="bg-white">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-bold">Excluir estadia?</AlertDialogTitle>
          <AlertDialogDescription>
            {estadia && (
              <>
                A estadia de {estadia.paciente}, de {formatarData(estadia.dataEntrada)} a{' '}
                {formatarData(estadia.dataSaida)} (acompanhante {estadia.acompanhante}), será
                apagada do Histórico, das estatísticas e dos próximos relatórios. Use só para
                um lançamento feito por engano. Não dá para desfazer.
              </>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {erro && (
          <p role="alert" className="text-sm text-red-600">{erro}</p>
        )}

        <AlertDialogFooter className="bg-slate-50">
          <AlertDialogCancel disabled={excluindo}>Cancelar</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirmar}
            disabled={excluindo}
          >
            {excluindo ? 'Excluindo...' : 'Excluir estadia'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
