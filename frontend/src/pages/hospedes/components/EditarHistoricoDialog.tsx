import { useState, type FormEvent } from 'react'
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
import { FieldDescription, FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field'
import { formatarData } from '@/lib/datas'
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
 * (do paciente) e a situação clínica (desta estadia). Datas e acompanhante não mudam:
 * são o registro do que aconteceu.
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
          <DialogTitle className="font-bold">Completar dados da estadia</DialogTitle>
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
  const [paciente, setPaciente] = useState<DadosPaciente>(() => dadosPacienteDe(estadia))
  const [situacao, setSituacao] = useState<SituacaoClinica | null>(estadia.situacaoClinica)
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
