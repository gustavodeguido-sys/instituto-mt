import { useEffect, useState } from 'react'
import { KeyRound, Pencil, UserCheck, UserX, UsersRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { lerSessao } from '@/services/AuthService'
import { buscarUsuarios } from '@/services/UsuariosService'
import type { Usuario } from '@/types/usuarios'
import { AlterarAcessoDialog } from './components/AlterarAcessoDialog'
import { EditarUsuarioDialog } from './components/EditarUsuarioDialog'
import { NovoUsuarioBtn } from './components/NovoUsuarioBtn'
import { RedefinirSenhaDialog } from './components/RedefinirSenhaDialog'
import { perfis, situacaoDe } from './rotulos'
import './UsuariosPage.css'

/**
 * Gestão de quem acessa o sistema (só administradores; ver RotaAdmin no App.tsx).
 * Ninguém é apagado: quem sai da gestão é desativado.
 */
export default function UsuariosPage() {
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [versao, setVersao] = useState(0)

  // useState: usuário escolhido em cada botão da linha (null = modal fechado).
  const [editado, setEditado] = useState<Usuario | null>(null)
  const [redefinindo, setRedefinindo] = useState<Usuario | null>(null)
  const [alterandoAcesso, setAlterandoAcesso] = useState<Usuario | null>(null)

  // id de quem está logado: a própria linha ganha o selo "você" e não pode ser
  // desativada nem ter a senha redefinida por aqui (o backend também recusa).
  const idLogado = lerSessao()?.id ?? ''

  // Depois de cadastrar/editar/desativar, muda a "versão" para o useEffect buscar de novo.
  const recarregar = () => setVersao((v) => v + 1)

  useEffect(() => {
    let cancelado = false // descarta a resposta se a página recarregar antes dela chegar
    buscarUsuarios()
      .then((lista) => {
        if (!cancelado) {
          setUsuarios(lista)
          setErro(null)
        }
      })
      .catch(() => { if (!cancelado) setErro('Não foi possível carregar os usuários.') })
      .finally(() => { if (!cancelado) setCarregando(false) })
    return () => { cancelado = true }
  }, [versao])

  return (
    <div className="usuarios-page flex min-h-0 flex-1 flex-col gap-[1.6vh]">
      <header className="flex items-end justify-between gap-4">
        <div>
          <h1 className="text-[clamp(1.5rem,2.2vw,2.5rem)] uppercase text-slate-900">Usuários</h1>
          <p className="mt-1 text-[clamp(12px,0.95vw,15px)] text-gray-600">
            Quem pode acessar o sistema e com qual perfil
          </p>
        </div>
        <NovoUsuarioBtn
          onCadastrado={recarregar}
          className="h-[4vh] min-h-8 bg-blue-600 px-3 text-[clamp(12px,0.95vw,15px)]
            text-white hover:bg-blue-700"
        />
      </header>

      <section
        className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-[1.2vw] bg-white shadow-sm"
        aria-labelledby="titulo-lista-usuarios"
      >
        <div className="px-[1.4vw] pt-[1.4vh] pb-[1vh]">
          <h2 id="titulo-lista-usuarios" className="text-[clamp(14px,1.15vw,20px)] text-slate-900">
            Contas de acesso
          </h2>
          <p className="text-[clamp(10px,0.82vw,13px)] text-slate-500">
            Quem sai da gestão deve ser desativado: a conta para de entrar, mas o histórico fica.
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <Table className="text-[clamp(11px,0.9vw,14px)]">
            <TableHeader className="sticky top-0 z-10 bg-slate-50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="pl-[1.4vw] text-[0.9em] uppercase text-slate-500">Nome</TableHead>
                <TableHead className="text-[0.9em] uppercase text-slate-500">ID de acesso</TableHead>
                <TableHead className="text-[0.9em] uppercase text-slate-500">Perfil</TableHead>
                <TableHead className="text-[0.9em] uppercase text-slate-500">Situação</TableHead>
                <TableHead className="pr-[1.4vw] text-right text-[0.9em] uppercase text-slate-500">
                  Ações
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {carregando || erro || usuarios.length === 0 ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={5} className="h-[26vh] whitespace-normal text-center">
                    <EstadoTabela carregando={carregando} erro={erro} />
                  </TableCell>
                </TableRow>
              ) : (
                usuarios.map((usuario) => {
                  const ehVoce = usuario.id === idLogado
                  const situacao = situacaoDe(usuario)
                  return (
                    <TableRow key={usuario.id} className={usuario.ativo ? undefined : 'opacity-60'}>
                      <TableCell className="pl-[1.4vw]">
                        <span className="font-bold text-slate-800">{usuario.nome}</span>
                        {ehVoce && (
                          <span className="ml-2 rounded-md bg-emerald-50 px-2 py-0.5 text-[0.85em] font-medium text-emerald-700">
                            você
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="font-mono text-slate-700">{usuario.login}</TableCell>
                      <TableCell>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[0.9em] font-medium
                            ${perfis[usuario.perfil].className}`}
                        >
                          {perfis[usuario.perfil].label}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={`rounded-md px-2 py-0.5 text-[0.9em] font-medium ${situacao.className}`}>
                          {situacao.label}
                        </span>
                      </TableCell>
                      <TableCell className="pr-[1.4vw]">
                        <div className="flex justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-xs"
                            onClick={() => setEditado(usuario)}
                            aria-label={`Editar ${usuario.nome}`}
                            title="Editar"
                          >
                            <Pencil />
                          </Button>
                          {/* A própria senha se troca em "Alterar senha", no menu
                              (pede a senha atual); por isso não aparece na sua linha. */}
                          {!ehVoce && (
                            <>
                              <Button
                                type="button"
                                variant="outline"
                                size="icon-xs"
                                onClick={() => setRedefinindo(usuario)}
                                aria-label={`Redefinir senha de ${usuario.nome}`}
                                title="Redefinir senha"
                              >
                                <KeyRound />
                              </Button>
                              <Button
                                type="button"
                                variant={usuario.ativo ? 'destructive' : 'outline'}
                                size="icon-xs"
                                onClick={() => setAlterandoAcesso(usuario)}
                                aria-label={`${usuario.ativo ? 'Desativar' : 'Reativar'} ${usuario.nome}`}
                                title={usuario.ativo ? 'Desativar' : 'Reativar'}
                              >
                                {usuario.ativo ? <UserX /> : <UserCheck />}
                              </Button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>

        <footer
          className="border-t px-[1.4vw] py-[0.8vh] text-[clamp(10px,0.82vw,13px)] text-slate-500"
        >
          {usuarios.filter((u) => u.ativo).length} ativos de {usuarios.length} cadastrados
        </footer>
      </section>

      <EditarUsuarioDialog
        usuario={editado}
        idLogado={idLogado}
        onFechar={() => setEditado(null)}
        onSalvo={recarregar}
      />
      <RedefinirSenhaDialog
        usuario={redefinindo}
        onFechar={() => setRedefinindo(null)}
        onConcluida={recarregar}
      />
      <AlterarAcessoDialog
        usuario={alterandoAcesso}
        onFechar={() => setAlterandoAcesso(null)}
        onConcluida={recarregar}
      />
    </div>
  )
}

// Conteúdo mostrado no lugar das linhas: carregando, erro ou lista vazia.
function EstadoTabela({ carregando, erro }: { carregando: boolean; erro: string | null }) {
  if (carregando) return <p className="text-slate-500">Carregando usuários...</p>
  if (erro) return <p role="alert" className="text-red-600">{erro}</p>

  return (
    <div className="flex flex-col items-center gap-2">
      <span className="flex size-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
        <UsersRound className="size-5" aria-hidden="true" />
      </span>
      <p className="font-bold text-slate-800">Nenhum usuário cadastrado</p>
      <p className="text-slate-500">Clique em "Novo usuário" para dar acesso a alguém.</p>
    </div>
  )
}
