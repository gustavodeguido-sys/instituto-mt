import { useState, type FormEvent } from 'react'
import { UserPlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { cadastrarUsuario } from '@/services/UsuariosService'
import type { Perfil, Usuario } from '@/types/usuarios'
import { CamposUsuario } from './CamposUsuario'
import { gerarSenhaProvisoria } from '../utils'
import { CampoSenhaProvisoria } from './CampoSenhaProvisoria'
import { CredenciaisParaEnviar } from './CredenciaisParaEnviar'

interface NovoUsuarioBtnProps {
  className?: string
  onCadastrado?: () => void
}

export function NovoUsuarioBtn({ className, onCadastrado }: NovoUsuarioBtnProps) {
  // useState: controla se o modal está aberto (o Dialog avisa via onOpenChange).
  const [open, setOpen] = useState(false)
  const [perfil, setPerfil] = useState<Perfil>('usuario')
  const [senha, setSenha] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  // Depois de salvar, o modal troca o formulário pelos dados a enviar à pessoa.
  const [criado, setCriado] = useState<Usuario | null>(null)

  // Cada abertura começa do zero, já com uma senha sorteada (o admin pode trocar).
  function handleOpenChange(aberto: boolean) {
    setOpen(aberto)
    setPerfil('usuario')
    setSenha(aberto ? gerarSenhaProvisoria() : '')
    setErro(null)
    setCriado(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const dados = new FormData(event.currentTarget)

    setSalvando(true)
    setErro(null)
    try {
      const usuario = await cadastrarUsuario({
        nome: String(dados.get('nome') ?? ''),
        login: String(dados.get('login') ?? ''),
        perfil,
        senhaProvisoria: senha,
      })
      setCriado(usuario)
      onCadastrado?.()
    } catch (e) {
      // Ex.: 'Já existe um usuário com o ID "maria".' (422 do backend)
      setErro(e instanceof Error ? e.message : 'Não foi possível cadastrar o usuário.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button type="button" className={className}>
            <UserPlus />
            Novo usuário
          </Button>
        }
      />

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-bold">
            {criado ? 'Usuário cadastrado' : 'Novo usuário'}
          </DialogTitle>
          <DialogDescription>
            {criado
              ? 'Falta só avisar a pessoa.'
              : 'A pessoa entra com a senha provisória e cria a própria no primeiro acesso.'}
          </DialogDescription>
        </DialogHeader>

        {criado ? (
          <>
            <CredenciaisParaEnviar nome={criado.nome} login={criado.login} senha={senha} />
            <DialogFooter className="mt-2">
              <DialogClose render={<Button type="button" />}>Concluir</DialogClose>
            </DialogFooter>
          </>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <CamposUsuario perfil={perfil} onPerfilChange={setPerfil} />
            <CampoSenhaProvisoria valor={senha} onChange={setSenha} />
            {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}

            <DialogFooter className="mt-1">
              <DialogClose render={<Button type="button" variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button type="submit" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Cadastrar usuário'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
