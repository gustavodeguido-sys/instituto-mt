import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CamposHospede } from '@/components/CamposHospede'
import { dadosPacienteDe, lerFormHospede } from '@/lib/hospedes'
import { atualizarHospede } from '@/services/HospedesService'
import {
  NUMEROS_QUARTO,
  type DadosPaciente,
  type Hospede,
  type NumeroQuarto,
} from '@/types/hospedes'

interface EditarHospedeDialogProps {
  // Hóspede sendo editado; null = modal fechado. Quem escolhe é o lápis da tabela.
  hospede: Hospede | null
  onFechar: () => void
  onSalvo?: () => void
}

export function EditarHospedeDialog({ hospede, onFechar, onSalvo }: EditarHospedeDialogProps) {
  return (
    <Dialog open={hospede !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-bold">Editar hóspede</DialogTitle>
          <DialogDescription>
            Corrija os dados da hospedagem. Para encerrar a estadia, use "Registrar saída".
          </DialogDescription>
        </DialogHeader>
        {/* key: cada hóspede ganha um formulário novo, com o estado (quarto, erro)
            começando do zero e os defaultValue lidos de novo. */}
        {hospede && (
          <FormEdicao key={hospede.id} hospede={hospede} onFechar={onFechar} onSalvo={onSalvo} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function FormEdicao({
  hospede,
  onFechar,
  onSalvo,
}: {
  hospede: Hospede
  onFechar: () => void
  onSalvo?: () => void
}) {
  // O quarto começa no atual. find em vez de cast: se a API devolver um número fora
  // da lista do formulário, o campo fica vazio e o usuário escolhe de novo.
  const [quarto, setQuarto] = useState<NumeroQuarto | null>(
    NUMEROS_QUARTO.find((numero) => numero === hospede.quarto) ?? null,
  )
  // Paciente começa com os dados atuais; sem lista de sugestões: na edição ele não muda.
  const [paciente, setPaciente] = useState<DadosPaciente>(() => dadosPacienteDe(hospede))
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!paciente.tipoTransplante) return setErro('Escolha o tipo de transplante.')
    if (!quarto) return setErro('Escolha o quarto do hóspede.')

    // Lê o formulário antes do await: depois dele o React pode ter descartado o evento.
    const dados = lerFormHospede(event.currentTarget, quarto, {
      ...paciente,
      tipoTransplante: paciente.tipoTransplante,
    })
    setSalvando(true)
    setErro(null)
    try {
      await atualizarHospede(hospede.id, dados)
      onSalvo?.()
      onFechar()
    } catch (e) {
      // Ex.: "O quarto 03 não tem vagas livres." (422 do backend ao trocar de quarto)
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar as alterações.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <CamposHospede
        hospede={hospede}
        paciente={paciente}
        onPacienteChange={setPaciente}
        quarto={quarto}
        onQuartoChange={setQuarto}
        quartoInvalido={erro !== null && !quarto}
        tipoInvalido={erro !== null && !paciente.tipoTransplante}
      />
      {erro && (
        <p role="alert" className="mt-4 text-sm text-red-600">{erro}</p>
      )}

      <DialogFooter className="mt-6">
        <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
        <Button type="submit" disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar alterações'}
        </Button>
      </DialogFooter>
    </form>
  )
}
