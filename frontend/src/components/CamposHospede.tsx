import { useId, useState } from "react";
import { CamposPaciente } from "@/components/CamposPaciente";
import { classeItemSelect, classeListaSelect } from "@/components/estilosSelect";
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldGroup, FieldLegend, FieldSet } from "@/components/ui/field"
import { hojeIso } from "@/lib/datas"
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
  // Só no cadastro: "Já saiu da casa" marcado troca o quarto pela data de saída (a
  // estadia vai para o Histórico). Sem onJaSaiuChange (edição), o campo nem aparece.
  jaSaiu?: boolean
  onJaSaiuChange?: (jaSaiu: boolean) => void
}

/**
 * Campos do formulário de hóspede, usados no "Adicionar hóspede" (NovoHospedeBtn, que
 * também registra estadias já encerradas) e no "Editar hóspede".
 * O paciente, o quarto e o "Já saiu da casa" são controlados pelo pai; os outros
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
  jaSaiu = false,
  onJaSaiuChange,
}: CamposHospedeProps) {
  // useId: ids únicos para ligar cada Label ao seu campo, mesmo com o modal de
  // cadastro e o de edição montados na mesma página.
  const id = useId()
  // useState: data de entrada escolhida, só para o `min` da data de saída.
  const [entrada, setEntrada] = useState(hospede?.dataEntrada ?? '')

  return (
    <FieldGroup>
      <FieldSet>
        <FieldLegend className="font-bold">Paciente</FieldLegend>
        {/* Estadia que já terminou: o paciente pode estar na casa agora (voltou depois),
            então não bloqueia quem tem hospedagem em aberto, e o tipo é opcional, como
            no resto do histórico. */}
        <CamposPaciente
          valor={paciente}
          onChange={onPacienteChange}
          pacientes={pacientes}
          bloquearEmAberto={!jaSaiu}
          tipoObrigatorio={!jaSaiu}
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

        {/* Só no cadastro (o pai passa onJaSaiuChange): o mesmo botão serve para quem
            está chegando e para registrar quem já passou pela casa. */}
        {onJaSaiuChange && (
          <Field orientation="horizontal" className="rounded-lg bg-slate-50 px-3 py-2.5">
            {/* border-slate-300: o index.css não define a cor --input do shadcn. */}
            <Checkbox
              id={`${id}-ja-saiu`}
              checked={jaSaiu}
              onCheckedChange={(marcado) => onJaSaiuChange(marcado)}
              className="mt-0.5 border-slate-300 bg-white"
            />
            <div className="flex flex-col gap-0.5">
              <Label htmlFor={`${id}-ja-saiu`} className="font-medium">
                Já saiu da casa
              </Label>
              <p className="text-xs text-slate-500">
                Marque para registrar uma estadia que já terminou: informe a data de saída.
                Ela vai direto para o Histórico e não ocupa quarto.
              </p>
            </div>
          </Field>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {/* Quem já saiu não ocupa vaga: no lugar do quarto aparece a data de saída
              (depois da entrada, para ficar na ordem de leitura). */}
          {!jaSaiu && (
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
          )}

          <Field>
            <Label htmlFor={`${id}-entrada`}>Data de entrada</Label>
            {/* Continua não controlado (defaultValue); o onChange só guarda a data para
                o `min` da saída acompanhar. */}
            <Input
              id={`${id}-entrada`}
              name="dataEntrada"
              type="date"
              defaultValue={hospede?.dataEntrada}
              onChange={(e) => setEntrada(e.target.value)}
              max={jaSaiu ? hojeIso() : undefined}
              required
            />
          </Field>

          {jaSaiu && (
            <Field>
              <Label htmlFor={`${id}-saida`}>Data de saída</Label>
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
          )}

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
              {/* Para estadias antigas a situação pode não ser conhecida. */}
              {jaSaiu && <option value="">Não informada</option>}
            </select>
          </Field>
        </div>
      </FieldSet>
    </FieldGroup>
  )
}
