import { useId } from 'react'
import { Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { gerarSenhaProvisoria } from '../utils'

interface CampoSenhaProvisoriaProps {
  // Controlado: o pai precisa do valor para mostrá-lo de novo depois de salvar.
  valor: string
  onChange: (valor: string) => void
}

/**
 * Senha provisória definida pelo administrador, usada no cadastro e no
 * "Redefinir senha". Fica visível (type="text") porque o administrador precisa
 * repassá-la; a pessoa é obrigada a trocá-la no primeiro acesso.
 */
export function CampoSenhaProvisoria({ valor, onChange }: CampoSenhaProvisoriaProps) {
  const id = useId()

  return (
    <Field>
      <Label htmlFor={`${id}-senha`}>Senha provisória</Label>
      <div className="flex gap-2">
        <Input
          id={`${id}-senha`}
          name="senhaProvisoria"
          type="text"
          value={valor}
          onChange={(e) => onChange(e.target.value)}
          autoComplete="off"
          spellCheck={false}
          minLength={8}
          maxLength={72}
          required
          aria-describedby={`${id}-ajuda`}
          className="font-mono"
        />
        <Button type="button" variant="outline" onClick={() => onChange(gerarSenhaProvisoria())}>
          <Sparkles />
          Gerar
        </Button>
      </div>
      <FieldDescription id={`${id}-ajuda`}>
        Pelo menos 8 caracteres. A pessoa troca por uma senha própria no primeiro acesso.
      </FieldDescription>
    </Field>
  )
}
