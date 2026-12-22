import { useId, useState } from 'react'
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
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { hojeIso } from '@/lib/datas'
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
  return (
    <AlertDialog open={hospede !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      {/* bg-white: o index.css não define a cor --popover que o componente usa. */}
      <AlertDialogContent className="bg-white">
        {/* key: cada hóspede ganha um formulário novo, com a data começando em hoje. */}
        {hospede && (
          <FormSaida
            key={hospede.id}
            hospede={hospede}
            onFechar={onFechar}
            onConcluida={onConcluida}
          />
        )}
      </AlertDialogContent>
    </AlertDialog>
  )
}

function FormSaida({
  hospede,
  onFechar,
  onConcluida,
}: {
  hospede: Hospede
  onFechar: () => void
  onConcluida?: () => void
}) {
  const id = useId()
  // useState: data da saída. Começa em hoje (o caso comum), mas pode ser trocada
  // quando a saída é registrada dias depois de a pessoa ter ido embora.
  const [dataSaida, setDataSaida] = useState(hojeIso)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function handleConfirmar() {
    if (!dataSaida) return setErro('Informe a data da saída.')
    setSalvando(true)
    setErro(null)
    try {
      await registrarSaida(hospede.id, dataSaida)
      onConcluida?.()
      onFechar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível registrar a saída.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <AlertDialogHeader>
        <AlertDialogTitle className="font-bold">Registrar saída?</AlertDialogTitle>
        <AlertDialogDescription>
          {hospede.paciente} e {hospede.acompanhante} saem da lista de hospedados e a vaga no
          quarto {hospede.quarto} fica livre. A estadia continua no Histórico e no relatório
          de hospedagem.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <Field>
        <Label htmlFor={`${id}-saida`}>Data da saída</Label>
        {/* min/max: entre a entrada e hoje (o backend confere de novo). */}
        <Input
          id={`${id}-saida`}
          type="date"
          value={dataSaida}
          onChange={(e) => setDataSaida(e.target.value)}
          min={hospede.dataEntrada}
          max={hojeIso()}
          required
          className="w-48"
        />
      </Field>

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
    </>
  )
}
