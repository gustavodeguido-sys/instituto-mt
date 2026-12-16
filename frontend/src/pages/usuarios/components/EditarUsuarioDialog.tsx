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
import { atualizarUsuario } from '@/services/UsuariosService'
import type { Perfil, Usuario } from '@/types/usuarios'
import { CamposUsuario } from './CamposUsuario'

interface EditarUsuarioDialogProps {
  // Usuário sendo editado; null = modal fechado. Quem escolhe é o lápis da tabela.
  usuario: Usuario | null
  // id de quem está logado: editando a si mesmo, o perfil fica travado.
  idLogado: string
  onFechar: () => void
  onSalvo?: () => void
}

export function EditarUsuarioDialog({ usuario, idLogado, onFechar, onSalvo }: EditarUsuarioDialogProps) {
  return (
    <Dialog open={usuario !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-bold">Editar usuário</DialogTitle>
          <DialogDescription>
            Corrija o nome, o ID de acesso ou o perfil. A senha não muda aqui.
          </DialogDescription>
        </DialogHeader>
        {/* key: cada usuário ganha um formulário novo, com o estado (perfil, erro)
            começando do zero e os defaultValue lidos de novo. */}
        {usuario && (
          <FormEdicao
            key={usuario.id}
            usuario={usuario}
            ehVoceMesmo={usuario.id === idLogado}
            onFechar={onFechar}
            onSalvo={onSalvo}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function FormEdicao({
  usuario,
  ehVoceMesmo,
  onFechar,
  onSalvo,
}: {
  usuario: Usuario
  ehVoceMesmo: boolean
  onFechar: () => void
  onSalvo?: () => void
}) {
  const [perfil, setPerfil] = useState<Perfil>(usuario.perfil)
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const dados = new FormData(event.currentTarget)

    setSalvando(true)
    setErro(null)
    try {
      await atualizarUsuario(usuario.id, {
        nome: String(dados.get('nome') ?? ''),
        login: String(dados.get('login') ?? ''),
        perfil,
      })
      onSalvo?.()
      onFechar()
    } catch (e) {
      // Ex.: "O sistema precisa de pelo menos um administrador ativo." (422)
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar as alterações.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <CamposUsuario
        usuario={usuario}
        perfil={perfil}
        onPerfilChange={setPerfil}
        perfilBloqueado={ehVoceMesmo}
      />
      {erro && <p role="alert" className="mt-4 text-sm text-red-600">{erro}</p>}

      <DialogFooter className="mt-6">
        <DialogClose render={<Button type="button" variant="outline" />}>Cancelar</DialogClose>
        <Button type="submit" disabled={salvando}>
          {salvando ? 'Salvando...' : 'Salvar alterações'}
        </Button>
      </DialogFooter>
    </form>
  )
}
