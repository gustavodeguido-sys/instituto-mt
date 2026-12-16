import { useId } from "react";
import { Field, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { NUMEROS_QUARTO, type Hospede, type NumeroQuarto } from "@/types/hospedes";

// Opções da lista de quartos no formato { value, label } que o `items` do Select espera:
// o value é o que vai para a API ('01'), o label é o que o usuário lê ("Quarto 01").
const opcoesQuarto = NUMEROS_QUARTO.map((numero) => ({ value: numero, label: `Quarto ${numero}` }))

interface CamposHospedeProps {
  // Sem hospede: campos vazios (cadastro). Com hospede: preenchidos (edição).
  hospede?: Hospede
  // O quarto é um Select controlado pelo pai, porque o `required` do HTML não vale
  // para o Select do Base UI: o pai valida a escolha no submit.
  quarto: NumeroQuarto | null
  onQuartoChange: (quarto: NumeroQuarto | null) => void
  quartoInvalido?: boolean
}

/**
 * Campos do formulário de hóspede, usados no "Adicionar hóspede" (NovoHospedeBtn)
 * e no "Editar hóspede". Os campos de texto são não controlados (defaultValue):
 * o submit do pai os lê com lerFormHospede (lib/hospedes.ts) pelo atributo name.
 */
export function CamposHospede({ hospede, quarto, onQuartoChange, quartoInvalido }: CamposHospedeProps) {
  // useId: ids únicos para ligar cada Label ao seu campo, mesmo com o modal de
  // cadastro e o de edição montados na mesma página.
  const id = useId()

  return (
    <FieldGroup>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <Label htmlFor={`${id}-paciente`}>Nome do paciente</Label>
          <Input
            id={`${id}-paciente`}
            name="paciente"
            placeholder="Nome completo"
            defaultValue={hospede?.paciente}
            required
          />
        </Field>

        <Field>
          <Label htmlFor={`${id}-transplante`}>Tipo de transplante</Label>
          <Input
            id={`${id}-transplante`}
            name="tipoTransplante"
            placeholder="Ex.: Transplante de rim"
            defaultValue={hospede?.tipoTransplante}
            required
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <Label htmlFor={`${id}-acompanhante`}>Acompanhante</Label>
          <Input
            id={`${id}-acompanhante`}
            name="acompanhante"
            placeholder="Nome completo"
            defaultValue={hospede?.acompanhante}
            required
          />
        </Field>

        <Field>
          <Label htmlFor={`${id}-parentesco`}>Parentesco</Label>
          <Input
            id={`${id}-parentesco`}
            name="parentesco"
            placeholder="Ex.: Mãe, Esposa"
            defaultValue={hospede?.parentesco ?? ''}
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field>
          <Label htmlFor={`${id}-quarto`}>Quarto</Label>
          {/* `items` diz ao SelectValue qual texto mostrar para o valor escolhido */}
          <Select
            value={quarto}
            onValueChange={(valor) => onQuartoChange(valor as NumeroQuarto | null)}
            items={opcoesQuarto}
          >
            <SelectTrigger
              id={`${id}-quarto`}
              className="h-9 w-full bg-white"
              aria-invalid={quartoInvalido}
            >
              <SelectValue placeholder="Escolha" />
            </SelectTrigger>
            {/* Mesmo ajuste do NovoLancamentoBtn: lista abaixo do campo e fundo
                explícito (o index.css não define --popover/--accent do shadcn). */}
            <SelectContent
              alignItemWithTrigger={false}
              className="bg-white p-1 text-slate-800 shadow-lg ring-slate-200"
            >
              {opcoesQuarto.map(({ value, label }) => (
                <SelectItem
                  key={value}
                  value={value}
                  className="py-1.5 focus:bg-emerald-50 focus:text-emerald-800
                    data-selected:font-bold data-selected:text-emerald-700"
                >
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field>
          <Label htmlFor={`${id}-entrada`}>Data de entrada</Label>
          <Input
            id={`${id}-entrada`}
            name="dataEntrada"
            type="date"
            defaultValue={hospede?.dataEntrada}
            required
          />
        </Field>

        <Field>
          <Label htmlFor={`${id}-situacao`}>Situação</Label>
          <select
            id={`${id}-situacao`}
            name="situacao"
            defaultValue={hospede?.situacaoClinica ?? 'pre-transplante'}
            className="h-9 w-full rounded-lg border border-input bg-white px-3 text-sm
              shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3
              focus-visible:ring-ring/50"
          >
            <option value="pre-transplante">Pré-transplante</option>
            <option value="pos-transplante">Pós-transplante</option>
            <option value="internado-hc">Internado no HC</option>
          </select>
        </Field>
      </div>
    </FieldGroup>
  )
}
