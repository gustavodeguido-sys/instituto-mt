import { useId } from 'react'
import { classeItemSelect, classeListaSelect } from '@/components/estilosSelect'
import { Field } from '@/components/ui/field'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { SituacaoClinica } from '@/types/hospedes'
import { situacoes } from '../rotulos'

// Com a opção "Não informada" (null): no histórico a situação é opcional.
const opcoes: { value: SituacaoClinica | null; label: string }[] = [
  { value: null, label: 'Não informada' },
  ...(['pre-transplante', 'pos-transplante', 'internado-hc'] as const).map((s) => ({
    value: s,
    label: situacoes[s].label,
  })),
]

/**
 * Situação clínica de uma estadia do histórico (completar dados e estadia antiga).
 */
export function CampoSituacaoClinica({
  valor,
  onChange,
}: {
  valor: SituacaoClinica | null
  onChange: (valor: SituacaoClinica | null) => void
}) {
  const id = useId()
  return (
    <Field>
      <Label htmlFor={id}>Situação clínica</Label>
      <Select
        value={valor}
        onValueChange={(novo) => onChange(novo as SituacaoClinica | null)}
        items={opcoes}
      >
        <SelectTrigger id={id} className="h-9 w-full bg-white">
          <SelectValue />
        </SelectTrigger>
        <SelectContent alignItemWithTrigger={false} className={classeListaSelect}>
          {opcoes.map(({ value, label }) => (
            <SelectItem key={label} value={value} className={classeItemSelect}>
              {label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  )
}
