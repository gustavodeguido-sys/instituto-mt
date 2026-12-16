import { useId, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { KeyRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldGroup } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { lerSessao, sair, trocarSenha } from '@/services/AuthService'

/**
 * Troca da própria senha. Atende dois casos:
 * - obrigatório: senha provisória (1º acesso ou redefinida por um administrador).
 *   O AppLayout manda para cá e não deixa entrar no sistema antes;
 * - voluntário: "Alterar senha" no menu lateral.
 *
 * Fica fora do AppLayout (sem sidebar), com o mesmo fundo do login: no caso
 * obrigatório a pessoa ainda não "entrou" no sistema.
 */
export default function TrocarSenhaPage() {
  const navigate = useNavigate()
  const id = useId()
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  const sessao = lerSessao()
  if (!sessao) return <Navigate to="/" replace />
  const obrigatoria = sessao.trocarSenha

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const dados = new FormData(event.currentTarget)
    const senhaAtual = String(dados.get('senhaAtual') ?? '')
    const novaSenha = String(dados.get('novaSenha') ?? '')

    // Conferência feita aqui mesmo: a API só recebe a nova senha uma vez.
    if (novaSenha !== String(dados.get('confirmacao') ?? '')) {
      return setErro('A confirmação não é igual à nova senha.')
    }

    setSalvando(true)
    setErro(null)
    try {
      await trocarSenha({ senhaAtual, novaSenha })
      navigate('/resumo', { replace: true })
    } catch (e) {
      // Ex.: "A senha atual está incorreta." (422 do backend)
      setErro(e instanceof Error ? e.message : 'Não foi possível trocar a senha.')
      setSalvando(false)
    }
  }

  function handleSair() {
    sair()
    navigate('/', { replace: true })
  }

  return (
    <main
      className="flex min-h-dvh items-center justify-center bg-linear-to-b from-[#0bb8a9]
        to-[#05524b] p-6"
    >
      <form
        onSubmit={handleSubmit}
        className="w-[min(440px,100%)] rounded-[clamp(16px,1.2vw,24px)] bg-white p-8 shadow-lg"
        aria-labelledby={`${id}-titulo`}
      >
        <span
          className="flex size-9 items-center justify-center rounded-lg bg-emerald-50
            text-emerald-600"
        >
          <KeyRound className="size-[18px]" aria-hidden="true" />
        </span>
        <h1
          id={`${id}-titulo`}
          className="mt-4 text-[clamp(18px,1.5vw,24px)] font-bold text-slate-900"
        >
          {obrigatoria ? 'Defina a sua senha' : 'Alterar senha'}
        </h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">
          {obrigatoria
            ? `Olá, ${sessao.nome}. Você entrou com uma senha provisória. Escolha uma
               senha só sua para continuar.`
            : 'Digite a senha atual e escolha a nova.'}
        </p>

        <FieldGroup>
          <Field>
            <Label htmlFor={`${id}-atual`}>
              {obrigatoria ? 'Senha provisória' : 'Senha atual'}
            </Label>
            <Input
              id={`${id}-atual`}
              name="senhaAtual"
              type="password"
              autoComplete="current-password"
              required
            />
          </Field>

          <Field>
            <Label htmlFor={`${id}-nova`}>Nova senha</Label>
            {/* maxLength 72: limite do BCrypt no backend (o resto seria ignorado). */}
            <Input
              id={`${id}-nova`}
              name="novaSenha"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
              aria-describedby={`${id}-regra`}
            />
            <FieldDescription id={`${id}-regra`}>Pelo menos 8 caracteres.</FieldDescription>
          </Field>

          <Field>
            <Label htmlFor={`${id}-confirmacao`}>Confirme a nova senha</Label>
            <Input
              id={`${id}-confirmacao`}
              name="confirmacao"
              type="password"
              autoComplete="new-password"
              minLength={8}
              maxLength={72}
              required
            />
          </Field>
        </FieldGroup>

        {erro && (
          <p role="alert" className="mt-4 text-sm text-red-600">{erro}</p>
        )}

        <div className="mt-6 flex items-center justify-between gap-3">
          {/* Obrigatória: não há "voltar ao sistema", só sair. */}
          {obrigatoria ? (
            <Button type="button" variant="ghost" onClick={handleSair}>
              Sair
            </Button>
          ) : (
            <Button type="button" variant="ghost" onClick={() => navigate('/resumo')}>
              Voltar ao sistema
            </Button>
          )}
          <Button type="submit" disabled={salvando} aria-busy={salvando}>
            {salvando ? 'Salvando...' : 'Salvar nova senha'}
          </Button>
        </div>
      </form>
    </main>
  )
}
