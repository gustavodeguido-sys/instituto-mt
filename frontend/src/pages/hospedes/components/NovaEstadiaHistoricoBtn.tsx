import { useEffect, useId, useState, type FormEvent } from 'react'
import { History } from 'lucide-react'
import { toast } from 'sonner'
import { CamposPaciente } from '@/components/CamposPaciente'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { hojeIso } from '@/lib/datas'
import { PACIENTE_VAZIO, limparDadosPaciente } from '@/lib/hospedes'
import { buscarPacientes, cadastrarEstadiaHistorico } from '@/services/HospedesService'
import type { DadosPaciente, PacienteCadastrado, SituacaoClinica } from '@/types/hospedes'
import { CampoSituacaoClinica } from './CampoSituacaoClinica'

interface NovaEstadiaHistoricoBtnProps {
  className?: string
  onCadastrada?: () => void
}

/**
 * "Registrar estadia antiga": adiciona ao histórico uma estadia que já terminou (por
 * exemplo, uma que faltou na planilha). Diferente do "Adicionar hóspede": tem data de
 * saída, não ocupa quarto e a situação clínica é opcional.
 */
export function NovaEstadiaHistoricoBtn({ className, onCadastrada }: NovaEstadiaHistoricoBtnProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [paciente, setPaciente] = useState<DadosPaciente>(PACIENTE_VAZIO)
  const [situacao, setSituacao] = useState<SituacaoClinica | null>(null)
  const [pacientes, setPacientes] = useState<PacienteCadastrado[]>([])
  // Entrada controlada: o `min` da saída acompanha a data de entrada escolhida.
  const [entrada, setEntrada] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  // Lista de pacientes para sugerir o cadastro existente (mesmo esquema do NovoHospedeBtn).
  useEffect(() => {
    if (!open) return
    let cancelado = false
    buscarPacientes()
      .then((lista) => { if (!cancelado) setPacientes(lista) })
      .catch(() => { if (!cancelado) setPacientes([]) })
    return () => { cancelado = true }
  }, [open])

  function handleOpenChange(aberto: boolean) {
    setOpen(aberto)
    setErro(null)
    setPaciente(PACIENTE_VAZIO)
    setSituacao(null)
    setEntrada('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const dados = new FormData(event.currentTarget)
    const parentesco = String(dados.get('parentesco') ?? '').trim()

    setSalvando(true)
    setErro(null)
    try {
      await cadastrarEstadiaHistorico({
        ...limparDadosPaciente(paciente),
        acompanhante: String(dados.get('acompanhante') ?? '').trim(),
        parentesco: parentesco || null,
        dataEntrada: entrada,
        dataSaida: String(dados.get('dataSaida')),
        situacaoClinica: situacao,
      })
      toast.success('Estadia registrada no histórico.')
      onCadastrada?.()
      handleOpenChange(false)
    } catch (e) {
      // Ex.: "Este paciente já tem uma estadia registrada nesse período." (422)
      setErro(e instanceof Error ? e.message : 'Não foi possível registrar a estadia.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button type="button" variant="outline" className={className}>
            <History />
            Registrar estadia antiga
          </Button>
        }
      />

      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-bold">Registrar estadia antiga</DialogTitle>
          <DialogDescription>
            Para uma estadia que já terminou. Para quem está chegando agora, use
            "Adicionar hóspede".
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <FieldSet>
              <FieldLegend className="font-bold">Paciente</FieldLegend>
              <CamposPaciente valor={paciente} onChange={setPaciente} pacientes={pacientes} />
            </FieldSet>

            <FieldSet>
              <FieldLegend className="font-bold">Acompanhante</FieldLegend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field>
                  <Label htmlFor={`${id}-acompanhante`}>Nome do acompanhante</Label>
                  <Input
                    id={`${id}-acompanhante`}
                    name="acompanhante"
                    placeholder="Nome completo"
                    maxLength={150}
                    required
                  />
                </Field>
                <Field>
                  <Label htmlFor={`${id}-parentesco`}>Parentesco</Label>
                  <Input
                    id={`${id}-parentesco`}
                    name="parentesco"
                    placeholder="Ex.: Mãe, Esposa"
                    maxLength={40}
                  />
                </Field>
              </div>
            </FieldSet>

            <FieldSet>
              <FieldLegend className="font-bold">Estadia</FieldLegend>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field>
                  <Label htmlFor={`${id}-entrada`}>Entrada</Label>
                  <Input
                    id={`${id}-entrada`}
                    type="date"
                    max={hojeIso()}
                    value={entrada}
                    onChange={(e) => setEntrada(e.target.value)}
                    required
                  />
                </Field>
                <Field>
                  <Label htmlFor={`${id}-saida`}>Saída</Label>
                  {/* min/max: o navegador já recusa saída antes da entrada ou no futuro
                      (o backend confere de novo). */}
                  <Input
                    id={`${id}-saida`}
                    name="dataSaida"
                    type="date"
                    min={entrada || undefined}
                    max={hojeIso()}
                    required
                  />
                </Field>
                <CampoSituacaoClinica valor={situacao} onChange={setSituacao} />
              </div>
            </FieldSet>
          </FieldGroup>

          {erro && (
            <p role="alert" className="mt-4 text-sm text-red-600">{erro}</p>
          )}

          <DialogFooter className="mt-6">
            <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
            <Button type="submit" disabled={salvando}>
              {salvando ? 'Salvando...' : 'Registrar estadia'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
