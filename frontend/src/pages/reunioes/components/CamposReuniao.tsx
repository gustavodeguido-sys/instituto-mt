import { useId } from 'react'
import { Field, FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import type { FormatoReuniao, Reuniao } from '@/types/reunioes'
import { ROTULOS_FORMATO } from '../utils'

// <select> nativo com o visual dos Inputs do shadcn.
const classeSelect = `h-9 w-full rounded-lg border border-input bg-white px-3 text-sm
  shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3
  focus-visible:ring-ring/50`

/**
 * Campos do formulário de reunião, usados no "Nova reunião" e no "Editar reunião".
 * Sem `reuniao`, os campos começam vazios; com ela, começam preenchidos.
 * Os inputs são não controlados (defaultValue): quem lê os valores é o submit do
 * formulário pai, via lerFormReuniao (utils.ts), pelo atributo name de cada campo.
 */
export function CamposReuniao({ reuniao }: { reuniao?: Reuniao }) {
  // useId: gera ids únicos para ligar cada Label ao seu campo (htmlFor), mesmo que
  // dois formulários de reunião existam na mesma tela.
  const id = useId()

  return (
    <FieldGroup className="mt-4">
      <Field>
        <Label htmlFor={`${id}-titulo`}>Título da reunião</Label>
        <Input
          id={`${id}-titulo`}
          name="titulo"
          type="text"
          defaultValue={reuniao?.titulo}
          required
        />
      </Field>
      <div className="grid grid-cols-3 gap-4">
        <Field>
          <Label htmlFor={`${id}-data`}>Data</Label>
          <Input id={`${id}-data`} name="data" type="date" defaultValue={reuniao?.data} required />
        </Field>
        <Field>
          <Label htmlFor={`${id}-inicio`}>Início</Label>
          <Input
            id={`${id}-inicio`}
            name="horaInicio"
            type="time"
            defaultValue={reuniao?.horaInicio}
            required
          />
        </Field>
        <Field>
          <Label htmlFor={`${id}-fim`}>Término</Label>
          <Input
            id={`${id}-fim`}
            name="horaFim"
            type="time"
            defaultValue={reuniao?.horaFim}
            required
          />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field>
          <Label htmlFor={`${id}-formato`}>Formato</Label>
          <select
            id={`${id}-formato`}
            name="formato"
            defaultValue={reuniao?.formato ?? 'online'}
            className={classeSelect}
          >
            {(Object.keys(ROTULOS_FORMATO) as FormatoReuniao[]).map((formato) => (
              <option key={formato} value={formato}>
                {ROTULOS_FORMATO[formato]}
              </option>
            ))}
          </select>
        </Field>
        <Field>
          <Label htmlFor={`${id}-local`}>Local / link</Label>
          <Input
            id={`${id}-local`}
            name="local"
            type="text"
            defaultValue={reuniao?.local}
            required
          />
        </Field>
      </div>
      <Field>
        <Label htmlFor={`${id}-pauta`}>Pauta (um item por linha)</Label>
        <Textarea
          id={`${id}-pauta`}
          name="pauta"
          rows={4}
          // A pauta é uma lista; no textarea, cada item vira uma linha.
          defaultValue={reuniao?.pauta.join('\n')}
        />
      </Field>
    </FieldGroup>
  )
}
