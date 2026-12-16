import { useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { redefinirSenha } from '@/services/UsuariosService'
import type { Usuario } from '@/types/usuarios'
import { gerarSenhaProvisoria } from '../utils'
import { CampoSenhaProvisoria } from './CampoSenhaProvisoria'
import { CredenciaisParaEnviar } from './CredenciaisParaEnviar'

interface RedefinirSenhaDialogProps {
  // Usuário escolhido na tabela; null = modal fechado.
  usuario: Usuario | null
  onFechar: () => void
  onConcluida?: () => void
}

// Para quem esqueceu a senha: o administrador define uma provisória e a repassa.
export function RedefinirSenhaDialog({ usuario, onFechar, onConcluida }: RedefinirSenhaDialogProps) {
  return (
    <Dialog open={usuario !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        {/* key: reabrir para outra pessoa sorteia outra senha e limpa o estado. */}
        {usuario && (
          <Conteudo key={usuario.id} usuario={usuario} onConcluida={onConcluida} />
        )}
      </DialogContent>
    </Dialog>
  )
}

function Conteudo({ usuario, onConcluida }: { usuario: Usuario; onConcluida?: () => void }) {
  // useState com função: sorteia a senha uma vez só, quando o conteúdo aparece.
  const [senha, setSenha] = useState(() => gerarSenhaProvisoria())
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [concluido, setConcluido] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSalvando(true)
    setErro(null)
    try {
      await redefinirSenha(usuario.id, senha)
      setConcluido(true)
      onConcluida?.()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível redefinir a senha.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle className="font-bold">
          {concluido ? 'Senha redefinida' : 'Redefinir senha'}
        </DialogTitle>
        <DialogDescription>
          {concluido
            ? 'A senha antiga deixou de valer.'
            : `${usuario.nome} passará a entrar com esta senha provisória e precisará
               trocá-la no próximo acesso. A senha atual deixa de valer.`}
        </DialogDescription>
      </DialogHeader>

      {concluido ? (
        <>
          <CredenciaisParaEnviar nome={usuario.nome} login={usuario.login} senha={senha} />
          <DialogFooter className="mt-2">
            <DialogClose render={<Button type="button" />}>Concluir</DialogClose>
          </DialogFooter>
        </>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <CampoSenhaProvisoria valor={senha} onChange={setSenha} />
          {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}

          <DialogFooter className="mt-1">
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button type="submit" disabled={salvando}>
              {salvando ? 'Salvando...' : 'Redefinir senha'}
            </Button>
          </DialogFooter>
        </form>
      )}
    </>
  )
}
