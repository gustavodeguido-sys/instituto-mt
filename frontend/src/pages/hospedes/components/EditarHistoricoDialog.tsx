import { useId, useState, type FormEvent } from 'react'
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
} from '@/components/ui/dialog'
import { Field, FieldDescription, FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { formatarData, hojeIso } from '@/lib/datas'
import { dadosPacienteDe, limparDadosPaciente } from '@/lib/hospedes'
import { atualizarHistorico } from '@/services/HospedesService'
import type { DadosPaciente, EstadiaHistorico, SituacaoClinica } from '@/types/hospedes'
import { formatarDias } from '../utils'
import { CampoSituacaoClinica } from './CampoSituacaoClinica'

interface EditarHistoricoDialogProps {
  // Estadia sendo editada; null = modal fechado.
  estadia: EstadiaHistorico | null
  // Quantas estadias o paciente tem: os dados dele valem para todas.
  estadiasDoPaciente: number
  onFechar: () => void
  onSalvo?: () => void
}

/**
 * Completa os dados de uma estadia encerrada: nascimento, origem e tipo de transplante
 * (do paciente) e, desta estadia, a situação clínica e as datas de entrada e saída
 * (para corrigir uma saída registrada no dia errado). O acompanhante não muda aqui.
 */
export function EditarHistoricoDialog({
  estadia,
  estadiasDoPaciente,
  onFechar,
  onSalvo,
}: EditarHistoricoDialogProps) {
  return (
    <Dialog open={estadia !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-bold">Editar estadia</DialogTitle>
          {estadia && (
            <DialogDescription>
              {formatarData(estadia.dataEntrada)} a {formatarData(estadia.dataSaida)} (
              {formatarDias(estadia.dias)}), acompanhante {estadia.acompanhante}.
            </DialogDescription>
          )}
        </DialogHeader>
        {/* key: cada estadia ganha um formulário novo, com o estado começando dos
            valores dela. */}
        {estadia && (
          <FormHistorico
            key={estadia.id}
            estadia={estadia}
            estadiasDoPaciente={estadiasDoPaciente}
            onFechar={onFechar}
            onSalvo={onSalvo}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function FormHistorico({
  estadia,
  estadiasDoPaciente,
  onFechar,
  onSalvo,
}: {
  estadia: EstadiaHistorico
  estadiasDoPaciente: number
  onFechar: () => void
  onSalvo?: () => void
}) {
  const id = useId()
  const [paciente, setPaciente] = useState<DadosPaciente>(() => dadosPacienteDe(estadia))
  const [situacao, setSituacao] = useState<SituacaoClinica | null>(estadia.situacaoClinica)
  // Datas controladas: o `min` da saída acompanha a entrada. Corrigem, por exemplo, uma
  // saída que foi registrada com a data de hoje em vez do dia em que a pessoa saiu.
  const [entrada, setEntrada] = useState(estadia.dataEntrada)
  const [saida, setSaida] = useState(estadia.dataSaida)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const p = limparDadosPaciente(paciente)

    setSalvando(true)
    setErro(null)
    try {
      await atualizarHistorico(estadia.id, {
        paciente: p.paciente,
        tipoTransplante: p.tipoTransplante,
        cidade: p.cidade,
        uf: p.uf,
        dataNascimento: p.dataNascimento,
        situacaoClinica: situacao,
        dataEntrada: entrada,
        dataSaida: saida,
      })
      toast.success('Dados da estadia salvos.')
      onSalvo?.()
      onFechar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar os dados.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup>
        <FieldSet>
          <FieldLegend className="font-bold">Paciente</FieldLegend>
          {estadiasDoPaciente > 1 && (
            <FieldDescription>
              Estes dados valem para as {estadiasDoPaciente} estadias deste paciente.
            </FieldDescription>
          )}
          <CamposPaciente valor={paciente} onChange={setPaciente} />
        </FieldSet>

        <FieldSet>
          <FieldLegend className="font-bold">Esta estadia</FieldLegend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field>
              <Label htmlFor={`${id}-entrada`}>Entrada</Label>
              <Input
                id={`${id}-entrada`}
                type="date"
                value={entrada}
                onChange={(e) => setEntrada(e.target.value)}
                max={saida || hojeIso()}
                required
              />
            </Field>
            <Field>
              <Label htmlFor={`${id}-saida`}>Saída</Label>
              {/* min/max: entre a entrada e hoje (o backend confere de novo). */}
              <Input
                id={`${id}-saida`}
                type="date"
                value={saida}
                onChange={(e) => setSaida(e.target.value)}
                min={entrada || undefined}
                max={hojeIso()}
                required
              />
            </Field>
          </div>
          <CampoSituacaoClinica valor={situacao} onChange={setSituacao} />
        </FieldSet>
      </FieldGroup>

      {erro && (
        <p role="alert" className="mt-4 text-sm text-red-600">{erro}</p>
      )}

      <DialogFooter className="mt-6">
        <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
        <Button type="submit" disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar dados'}
        </Button>
      </DialogFooter>
    </form>
  )
}
