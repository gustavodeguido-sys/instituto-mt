import { useId } from 'react'
import { Field, FieldDescription, FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Perfil, Usuario } from '@/types/usuarios'
import { perfis } from '../rotulos'

// Opções no formato { value, label } que o `items` do Select espera.
const opcoesPerfil = (Object.keys(perfis) as Perfil[]).map((valor) => ({
  value: valor,
  label: perfis[valor].label,
}))

interface CamposUsuarioProps {
  // Sem usuario: campos vazios (cadastro). Com usuario: preenchidos (edição).
  usuario?: Usuario
  // O perfil é um Select controlado pelo pai (o Select do Base UI não entra no
  // FormData como um input comum); nome e login são lidos do form pelo atributo name.
  perfil: Perfil
  onPerfilChange: (perfil: Perfil) => void
  // true quando o administrador edita a si mesmo: o backend não deixa mudar o
  // próprio perfil, então o campo fica travado e explica o porquê.
  perfilBloqueado?: boolean
}

/** Nome, ID de acesso e perfil: usados no cadastro e na edição de usuário. */
export function CamposUsuario({
  usuario,
  perfil,
  onPerfilChange,
  perfilBloqueado = false,
}: CamposUsuarioProps) {
  // useId: liga cada Label ao seu campo mesmo com dois modais montados na página.
  const id = useId()

  return (
    <FieldGroup>
      <Field>
        <Label htmlFor={`${id}-nome`}>Nome</Label>
        <Input
          id={`${id}-nome`}
          name="nome"
          placeholder="Ex.: Dra. Maria Souza"
          defaultValue={usuario?.nome}
          maxLength={150}
          required
        />
      </Field>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field>
          <Label htmlFor={`${id}-login`}>ID de acesso</Label>
          {/* pattern \S+: uma palavra só, como o backend exige. O ID é guardado em
              minúsculas, então "Maria" e "maria" são o mesmo. */}
          <Input
            id={`${id}-login`}
            name="login"
            placeholder="Ex.: maria.souza"
            defaultValue={usuario?.login}
            autoComplete="off"
            minLength={3}
            maxLength={150}
            pattern="\S+"
            title="Uma palavra só, sem espaços"
            required
            aria-describedby={`${id}-login-ajuda`}
          />
          <FieldDescription id={`${id}-login-ajuda`}>
            É o que a pessoa digita no login. Sem espaços.
          </FieldDescription>
        </Field>

        <Field>
          <Label htmlFor={`${id}-perfil`}>Perfil</Label>
          <Select
            value={perfil}
            onValueChange={(valor) => valor && onPerfilChange(valor as Perfil)}
            items={opcoesPerfil}
            disabled={perfilBloqueado}
          >
            <SelectTrigger
              id={`${id}-perfil`}
              className="h-9 w-full bg-white"
              aria-describedby={`${id}-perfil-ajuda`}
            >
              <SelectValue />
            </SelectTrigger>
            {/* Mesmo ajuste do CamposHospede: lista abaixo do campo e fundo explícito
                (o index.css não define --popover/--accent do shadcn). */}
            <SelectContent
              alignItemWithTrigger={false}
              className="bg-white p-1 text-slate-800 shadow-lg ring-slate-200"
            >
              {opcoesPerfil.map(({ value, label }) => (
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
          <FieldDescription id={`${id}-perfil-ajuda`}>
            {perfilBloqueado
              ? 'Você não pode mudar o seu próprio perfil.'
              : perfis[perfil].descricao}
          </FieldDescription>
        </Field>
      </div>
    </FieldGroup>
  )
}
