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
import { atualizarReuniao } from '@/services/ReuniaoService'
import type { Reuniao } from '@/types/reunioes'
import { lerFormReuniao } from '../utils'
import { CamposReuniao } from './CamposReuniao'

interface EditarReuniaoDialogProps {
  // Reunião sendo editada; null = modal fechado. A página guarda qual reunião foi
  // escolhida (no card ou na lista), por isso o modal não tem botão próprio de abrir.
  reuniao: Reuniao | null
  onFechar: () => void
  onSalva?: () => void
}

export function EditarReuniaoDialog({ reuniao, onFechar, onSalva }: EditarReuniaoDialogProps) {
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  function handleOpenChange(aberto: boolean) {
    if (!aberto) {
      setErro(null)
      onFechar()
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reuniao) return
    // Mantém os participantes atuais: o formulário ainda não permite alterá-los, e o
    // PUT substitui a reunião inteira (mandar [] apagaria todos).
    const dados = lerFormReuniao(event.currentTarget, reuniao.participantes)

    setSalvando(true)
    setErro(null)
    try {
      await atualizarReuniao(reuniao.id, dados)
      onSalva?.()
      onFechar()
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar a reunião.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <Dialog open={reuniao !== null} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {/* key: ao trocar de reunião, o formulário é recriado e os defaultValue valem
            de novo (defaultValue só é lido na primeira montagem do input). */}
        {reuniao && (
          <form key={reuniao.id} onSubmit={handleSubmit}>
            <DialogHeader>
              <DialogTitle className="font-bold">Editar reunião</DialogTitle>
              <DialogDescription>Altere os dados e salve para atualizar a agenda.</DialogDescription>
            </DialogHeader>

            <CamposReuniao reuniao={reuniao} />

            {erro && (
              <p role="alert" className="mt-4 text-sm text-red-600">{erro}</p>
            )}

            <DialogFooter className="mt-6">
              <DialogClose render={<Button type="button" variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button type="submit" disabled={salvando}>
                {salvando ? 'Salvando...' : 'Salvar alterações'}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
