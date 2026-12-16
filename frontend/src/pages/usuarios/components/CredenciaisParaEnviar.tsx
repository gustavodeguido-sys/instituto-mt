import { useState } from 'react'
import { Check, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface CredenciaisParaEnviarProps {
  nome: string
  login: string
  senha: string
}

/**
 * Mostrado depois de cadastrar alguém ou redefinir a senha: o que o administrador
 * precisa repassar à pessoa. É a última vez que a senha provisória aparece; o
 * backend só guarda o hash dela.
 */
export function CredenciaisParaEnviar({ nome, login, senha }: CredenciaisParaEnviarProps) {
  const [copiado, setCopiado] = useState(false)

  const texto =
    `Acesso ao sistema do Instituto Mais Transplantes\n` +
    `Endereço: ${window.location.origin}\n` +
    `ID: ${login}\n` +
    `Senha provisória: ${senha}\n` +
    `No primeiro acesso o sistema vai pedir para você criar a sua própria senha.`

  async function handleCopiar() {
    try {
      await navigator.clipboard.writeText(texto)
      setCopiado(true)
    } catch {
      // Sem permissão de área de transferência: o texto continua na tela para copiar à mão.
      setCopiado(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-slate-600">
        Envie estes dados para <strong className="text-slate-800">{nome}</strong> por um canal
        privado (ex.: mensagem direta). Esta é a última vez que a senha aparece.
      </p>
      <dl
        className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-lg bg-slate-50 p-4
          text-sm"
      >
        <dt className="text-slate-500">ID</dt>
        <dd className="font-mono font-medium text-slate-900">{login}</dd>
        <dt className="text-slate-500">Senha provisória</dt>
        <dd className="font-mono font-medium text-slate-900">{senha}</dd>
      </dl>
      <Button type="button" variant="outline" onClick={handleCopiar} className="self-start">
        {copiado ? <Check /> : <Copy />}
        {copiado ? 'Copiado' : 'Copiar mensagem'}
      </Button>
    </div>
  )
}
