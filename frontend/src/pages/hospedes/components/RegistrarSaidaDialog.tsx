import { useState } from 'react'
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
import { registrarSaida } from '@/services/HospedesService'
import type { Hospede } from '@/types/hospedes'

interface RegistrarSaidaDialogProps {
  // Hóspede escolhido no botão da tabela; null = confirmação fechada.
  hospede: Hospede | null
  onFechar: () => void
  onConcluida?: () => void
}

// Confirmação antes do check-out. AlertDialog (e não Dialog): é o componente para
// ações que pedem confirmação; ele não fecha ao clicar fora, evitando engano.
export function RegistrarSaidaDialog({ hospede, onFechar, onConcluida }: RegistrarSaidaDialogProps) {
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  function fechar() {
    setErro(null)
    onFechar()
  }

  async function handleConfirmar() {
    if (!hospede) return
    setSalvando(true)
    setErro(null)
    try {
      await registrarSaida(hospede.id)
      onConcluida?.()
      fechar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível registrar a saída.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <AlertDialog open={hospede !== null} onOpenChange={(aberto) => !aberto && fechar()}>
      {/* bg-white: o index.css não define a cor --popover que o componente usa. */}
      <AlertDialogContent className="bg-white">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-bold">Registrar saída?</AlertDialogTitle>
          <AlertDialogDescription>
            A saída de {hospede?.paciente} e de {hospede?.acompanhante} será registrada com
            a data de hoje. Eles saem da lista de hospedados e a vaga no quarto{' '}
            {hospede?.quarto} fica livre. A estadia continua no relatório de hospedagem.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {erro && (
          <p role="alert" className="text-sm text-red-600">{erro}</p>
        )}

        <AlertDialogFooter className="bg-slate-50">
          <AlertDialogCancel disabled={salvando}>Cancelar</AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirmar}
            disabled={salvando}
          >
            {salvando ? 'Registrando...' : 'Registrar saída'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
