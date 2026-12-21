import { Button } from '@/components/ui/button'

interface PaginacaoProps {
  pagina: number
  totalPaginas: number
  onMudar: (pagina: number) => void
}

/**
 * Navegação entre páginas das tabelas da tela de hóspedes (abas "Hospedados agora" e
 * "Histórico"). Quem guarda a página atual e fatia a lista é a aba; aqui só os botões.
 */
export function Paginacao({ pagina, totalPaginas, onMudar }: PaginacaoProps) {
  return (
    <nav className="flex items-center gap-1" aria-label="Paginação">
      <Button
        type="button"
        variant="link"
        size="xs"
        onClick={() => onMudar(pagina - 1)}
        disabled={pagina === 1}
        className="text-[1em] text-blue-600"
      >
        ‹ Anterior
      </Button>
      {Array.from({ length: totalPaginas }, (_, i) => i + 1).map((numero) => (
        <Button
          key={numero}
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => onMudar(numero)}
          aria-current={numero === pagina ? 'page' : undefined}
          className={`text-[1em] ${
            numero === pagina ? 'border-emerald-500 font-bold text-emerald-700' : 'text-slate-600'
          }`}
        >
          {numero}
        </Button>
      ))}
      <Button
        type="button"
        variant="link"
        size="xs"
        onClick={() => onMudar(pagina + 1)}
        disabled={pagina === totalPaginas}
        className="text-[1em] text-blue-600"
      >
        Próxima ›
      </Button>
    </nav>
  )
}
