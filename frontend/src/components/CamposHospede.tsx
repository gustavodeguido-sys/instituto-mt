import { useId } from "react";
import { CamposPaciente } from "@/components/CamposPaciente";
import { classeItemSelect, classeListaSelect } from "@/components/estilosSelect";
import { Field, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  NUMEROS_QUARTO,
  type DadosPaciente,
  type Hospede,
  type NumeroQuarto,
  type PacienteCadastrado,
} from "@/types/hospedes";

// Opções da lista de quartos no formato { value, label } que o `items` do Select espera:
// o value é o que vai para a API ('01'), o label é o que o usuário lê ("Quarto 01").
const opcoesQuarto = NUMEROS_QUARTO.map((numero) => ({ value: numero, label: `Quarto ${numero}` }))

interface CamposHospedeProps {
  // Sem hospede: campos vazios (cadastro). Com hospede: preenchidos (edição).
  hospede?: Hospede
  // Parte do paciente: controlada pelo pai (ver CamposPaciente).
  paciente: DadosPaciente
  onPacienteChange: (paciente: DadosPaciente) => void
  // Só no cadastro: lista para sugerir o cadastro de quem volta à casa.
  pacientes?: PacienteCadastrado[]
  // O quarto é um Select controlado pelo pai, porque o `required` do HTML não vale
  // para o Select do Base UI: o pai valida a escolha no submit.
  quarto: NumeroQuarto | null
  onQuartoChange: (quarto: NumeroQuarto | null) => void
  quartoInvalido?: boolean
  // Mesma ideia do quarto: o tipo de transplante é um Select, validado pelo pai.
  tipoInvalido?: boolean
}

/**
 * Campos do formulário de hóspede, usados no "Adicionar hóspede" (NovoHospedeBtn)
 * e no "Editar hóspede". O paciente e o quarto são controlados pelo pai; os outros
 * campos são não controlados (defaultValue) e o submit os lê com lerFormHospede
 * (lib/hospedes.ts) pelo atributo name.
 */
export function CamposHospede({
  hospede,
  paciente,
  onPacienteChange,
  pacientes,
  quarto,
  onQuartoChange,
  quartoInvalido,
  tipoInvalido,
}: CamposHospedeProps) {
  // useId: ids únicos para ligar cada Label ao seu campo, mesmo com o modal de
  // cadastro e o de edição montados na mesma página.
  const id = useId()

  return (
    <FieldGroup>
      <FieldSet>
        <FieldLegend className="font-bold">Paciente</FieldLegend>
        <CamposPaciente
          valor={paciente}
          onChange={onPacienteChange}
          pacientes={pacientes}
          bloquearEmAberto
          tipoObrigatorio
          tipoInvalido={tipoInvalido}
        />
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
              defaultValue={hospede?.acompanhante}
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
              defaultValue={hospede?.parentesco ?? ''}
              maxLength={40}
            />
          </Field>
        </div>
      </FieldSet>

      <FieldSet>
        <FieldLegend className="font-bold">Hospedagem</FieldLegend>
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
              <SelectContent alignItemWithTrigger={false} className={classeListaSelect}>
                {opcoesQuarto.map(({ value, label }) => (
                  <SelectItem key={value} value={value} className={classeItemSelect}>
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
      </FieldSet>
    </FieldGroup>
  )
}
