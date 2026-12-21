import { useId, useMemo } from 'react'
import { UserCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { classeItemSelect, classeListaSelect } from '@/components/estilosSelect'
import { formatarData, hojeIso } from '@/lib/datas'
import { normalizar } from '@/lib/texto'
import { ROTULOS_TIPO_TRANSPLANTE } from '@/lib/hospedes'
import {
  TIPOS_TRANSPLANTE,
  UFS,
  type DadosPaciente,
  type PacienteCadastrado,
  type TipoTransplante,
  type Uf,
} from '@/types/hospedes'

// Opções da UF no formato { value, label } do `items` do Select. O item null é o
// "não informado": o Base UI trata null como "nada escolhido" e mostra o label "—".
const opcoesUf: { value: Uf | null; label: string }[] = [
  { value: null, label: '—' },
  ...UFS.map((uf) => ({ value: uf, label: uf })),
]

// Tipos de transplante na ordem da lista. A versão opcional (histórico) começa com o
// "Não informado" (null), como a UF.
const opcoesTipo: { value: TipoTransplante | null; label: string }[] = TIPOS_TRANSPLANTE.map(
  (tipo) => ({ value: tipo, label: ROTULOS_TIPO_TRANSPLANTE[tipo] }),
)
const opcoesTipoOpcional = [{ value: null, label: 'Não informado' }, ...opcoesTipo]

// Quantas letras digitar antes de sugerir cadastros, e quantos mostrar no máximo.
const MINIMO_PARA_SUGERIR = 3
const MAXIMO_SUGESTOES = 4

interface CamposPacienteProps {
  valor: DadosPaciente
  onChange: (valor: DadosPaciente) => void
  // Pacientes já cadastrados. Com a lista, o campo de nome sugere o cadastro existente
  // (cadastros novos). Sem ela (edição), não há sugestões: o paciente já está definido.
  pacientes?: PacienteCadastrado[]
  // Check-in de quem está chegando: paciente com hospedagem em aberto não pode ser
  // escolhido (ele já está na casa).
  bloquearEmAberto?: boolean
  // Quem está na casa precisa do tipo de transplante; no histórico ele é opcional.
  tipoObrigatorio?: boolean
  // Marca o campo de tipo em vermelho (o pai tentou salvar sem escolher).
  tipoInvalido?: boolean
}

/**
 * Campos do paciente: nome, tipo de transplante, nascimento e origem (cidade + UF).
 * Usado no cadastro e na edição de hóspede e nos formulários do histórico.
 * Campos controlados: o pai guarda o DadosPaciente e envia com limparDadosPaciente.
 */
export function CamposPaciente({
  valor,
  onChange,
  pacientes,
  bloquearEmAberto = false,
  tipoObrigatorio = false,
  tipoInvalido = false,
}: CamposPacienteProps) {
  const id = useId()

  // Atualiza um campo só, mantendo os outros.
  function mudar<K extends keyof DadosPaciente>(campo: K, novo: DadosPaciente[K]) {
    onChange({ ...valor, [campo]: novo })
  }

  // useMemo: só refaz a busca quando o nome digitado ou a lista mudam.
  // Todas as palavras digitadas precisam aparecer no nome ("gui neiva" acha "Guilherme Neiva").
  const sugestoes = useMemo(() => {
    const termo = normalizar(valor.paciente.trim())
    if (!pacientes || valor.pacienteId || termo.length < MINIMO_PARA_SUGERIR) return []
    const palavras = termo.split(/\s+/)
    return pacientes
      .filter((p) => palavras.every((palavra) => normalizar(p.nome).includes(palavra)))
      .slice(0, MAXIMO_SUGESTOES)
  }, [pacientes, valor.paciente, valor.pacienteId])

  // Escolher um cadastro existente preenche o formulário com os dados dele.
  function usarCadastro(p: PacienteCadastrado) {
    onChange({
      pacienteId: p.id,
      paciente: p.nome,
      tipoTransplante: p.tipoTransplante,
      cidade: p.cidade,
      uf: p.uf,
      dataNascimento: p.dataNascimento,
    })
  }

  return (
    <>
      <Field>
        <Label htmlFor={`${id}-paciente`}>Nome do paciente</Label>
        <Input
          id={`${id}-paciente`}
          value={valor.paciente}
          onChange={(e) => mudar('paciente', e.target.value)}
          placeholder="Nome completo"
          maxLength={150}
          autoComplete="off"
          required
        />
      </Field>

      {/* Cadastro existente escolhido: avisa que as alterações vão para ele. */}
      {pacientes && valor.pacienteId && (
        <div
          className="flex items-center justify-between gap-3 rounded-lg bg-emerald-50 px-3 py-2
            text-sm text-emerald-800"
        >
          <span className="flex items-center gap-2">
            <UserCheck className="size-4 shrink-0" aria-hidden="true" />
            Paciente já cadastrado: os dados abaixo atualizam o cadastro dele.
          </span>
          <Button
            type="button"
            variant="link"
            size="xs"
            className="shrink-0 text-emerald-800"
            onClick={() => mudar('pacienteId', null)}
          >
            É outra pessoa
          </Button>
        </div>
      )}

      {/* Nome parecido com um cadastro: oferece reaproveitar, para quem volta à casa
          não virar um paciente novo (o que distorceria as estatísticas). */}
      {sugestoes.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm">
          <p className="mb-1.5 font-medium text-amber-800">Já passou pela casa?</p>
          <ul className="flex flex-col gap-1">
            {sugestoes.map((p) => {
              const bloqueado = bloquearEmAberto && p.hospedagemEmAberto
              const detalhes = [
                [p.cidade, p.uf].filter(Boolean).join(' - '),
                p.ultimaEntrada && `última entrada em ${formatarData(p.ultimaEntrada)}`,
              ].filter(Boolean)
              return (
                <li key={p.id} className="flex items-center justify-between gap-3">
                  <span className="text-slate-700">
                    <strong className="font-bold text-slate-900">{p.nome}</strong>
                    {detalhes.length > 0 && ` · ${detalhes.join(' · ')}`}
                  </span>
                  {bloqueado ? (
                    <span className="shrink-0 text-xs text-slate-500">já está na casa</span>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      className="shrink-0 bg-white"
                      onClick={() => usarCadastro(p)}
                    >
                      Usar cadastro
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <Label htmlFor={`${id}-transplante`}>
            Tipo de transplante{!tipoObrigatorio && <Opcional />}
          </Label>
          {/* Lista fixa: no histórico tem também "Não informado" (null); para quem está
              na casa é obrigatório, e o pai confere no submit (Select não tem `required`). */}
          <Select
            value={valor.tipoTransplante}
            onValueChange={(tipo) => mudar('tipoTransplante', tipo as TipoTransplante | null)}
            items={tipoObrigatorio ? opcoesTipo : opcoesTipoOpcional}
          >
            <SelectTrigger
              id={`${id}-transplante`}
              className="h-9 w-full bg-white"
              aria-invalid={tipoInvalido}
            >
              <SelectValue placeholder="Escolha" />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className={classeListaSelect}>
              {(tipoObrigatorio ? opcoesTipo : opcoesTipoOpcional).map(({ value, label }) => (
                <SelectItem key={label} value={value} className={classeItemSelect}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <Label htmlFor={`${id}-nascimento`}>
            Data de nascimento<Opcional />
          </Label>
          <Input
            id={`${id}-nascimento`}
            type="date"
            max={hojeIso()}
            value={valor.dataNascimento ?? ''}
            onChange={(e) => mudar('dataNascimento', e.target.value || null)}
          />
        </Field>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_7rem]">
        <Field>
          <Label htmlFor={`${id}-cidade`}>
            Cidade de origem<Opcional />
          </Label>
          <Input
            id={`${id}-cidade`}
            value={valor.cidade ?? ''}
            onChange={(e) => mudar('cidade', e.target.value)}
            placeholder="Ex.: Divinópolis"
            maxLength={100}
          />
        </Field>
        <Field>
          <Label htmlFor={`${id}-uf`}>UF</Label>
          <Select
            value={valor.uf}
            onValueChange={(uf) => mudar('uf', uf as Uf | null)}
            items={opcoesUf}
          >
            <SelectTrigger id={`${id}-uf`} className="h-9 w-full bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent alignItemWithTrigger={false} className={classeListaSelect}>
              {opcoesUf.map(({ value, label }) => (
                <SelectItem key={label} value={value} className={classeItemSelect}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>
    </>
  )
}

function Opcional() {
  return <span className="font-normal text-slate-400"> (opcional)</span>
}
