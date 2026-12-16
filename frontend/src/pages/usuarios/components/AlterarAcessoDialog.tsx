import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { desativarUsuario, reativarUsuario } from '@/services/UsuariosService'
import type { Usuario } from '@/types/usuarios'

interface AlterarAcessoDialogProps {
  // Usuário escolhido na tabela; null = confirmação fechada. Se ele está ativo, a
  // ação é desativar; se não, reativar.
  usuario: Usuario | null
  onFechar: () => void
  onConcluida?: () => void
}

// AlertDialog (e não Dialog): pede confirmação e não fecha ao clicar fora.
export function AlterarAcessoDialog({ usuario, onFechar, onConcluida }: AlterarAcessoDialogProps) {
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const desativando = usuario?.ativo ?? true

  function fechar() {
    setErro(null)
    onFechar()
  }

  async function handleConfirmar() {
    if (!usuario) return
    setSalvando(true)
    setErro(null)
    try {
      await (desativando ? desativarUsuario(usuario.id) : reativarUsuario(usuario.id))
      onConcluida?.()
      fechar()
    } catch (e) {
      // Ex.: "O sistema precisa de pelo menos um administrador ativo." (422)
      setErro(e instanceof Error ? e.message : 'Não foi possível alterar o acesso.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <AlertDialog open={usuario !== null} onOpenChange={(aberto) => !aberto && fechar()}>
      {/* bg-white: o index.css não define a cor --popover que o componente usa. */}
      <AlertDialogContent className="bg-white">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-bold">
            {desativando ? 'Desativar usuário?' : 'Reativar usuário?'}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {desativando
              ? `${usuario?.nome} não conseguirá mais entrar no sistema. Nada do que essa
                 pessoa registrou é apagado, e você pode reativar a conta depois.`
              : `${usuario?.nome} volta a conseguir entrar com a senha que já tinha. Se
                 ela não lembrar, use "Redefinir senha".`}
          </AlertDialogDescription>
        </AlertDialogHeader>

        {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}

        <AlertDialogFooter className="bg-slate-50">
          <AlertDialogCancel disabled={salvando}>Cancelar</AlertDialogCancel>
          <Button
            type="button"
            variant={desativando ? 'destructive' : 'default'}
            onClick={handleConfirmar}
            disabled={salvando}
          >
            {salvando ? 'Salvando...' : desativando ? 'Desativar' : 'Reativar'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
