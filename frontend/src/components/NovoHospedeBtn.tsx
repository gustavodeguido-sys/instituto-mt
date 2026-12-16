import { useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { CamposHospede } from "@/components/CamposHospede";
import { lerFormHospede } from "@/lib/hospedes";
import type { NumeroQuarto } from "@/types/hospedes";
import { cadastrarHospede } from "@/services/HospedesService";

interface NovoHospedeBtnProps {
  className?: string;
  onCadastrado?: () => void;
  // Texto do botão: o mesmo cadastro é o "Adicionar hóspede" da tela Hóspedes
  // e o "Novo check-in" da tela Resumo.
  rotulo?: string;
}

export default function NovoHospedeBtn({
  className,
  onCadastrado,
  rotulo = 'Adicionar hóspede',
}: NovoHospedeBtnProps) {
  // useState: controla se o modal está aberto. O Dialog avisa as mudanças
  // (clicar fora, ESC, botão fechar) via onOpenChange, que atualiza este estado.
  const [open, setOpen] = useState(false);
  const [cadastrando, setCadastrando] = useState(false);
  const [erro, setErro] = useState<string | null>(null)
  // useState: quarto escolhido na lista. O Select é controlado (como em NovoLancamentoBtn)
  // para validarmos a escolha no submit; null = nenhum quarto escolhido ainda.
  const [quarto, setQuarto] = useState<NumeroQuarto | null>(null)

  // Ao abrir ou fechar o modal, limpa o erro e o quarto do cadastro anterior
  // (os inputs de texto já recomeçam vazios porque o conteúdo do Dialog é desmontado).
  const handleOpenChange = (aberto: boolean) => {
    setOpen(aberto)
    setErro(null)
    setQuarto(null)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // O `required` do HTML não vale para o Select do Base UI, então validamos aqui.
    if (!quarto) return setErro('Escolha o quarto do hóspede.')

    const dados = lerFormHospede(event.currentTarget, quarto)

    setCadastrando(true)
    setErro(null)
    try {
      await cadastrarHospede(dados)
      onCadastrado?.()
      handleOpenChange(false)
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível fazer o cadastro.')
    } finally {
      setCadastrando(false)
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button type="button" className={className}>
            <Plus />
            {rotulo}
          </Button>
        }
      />

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-bold">Adicionar hóspede</DialogTitle>
          <DialogDescription>
            Cadastre o paciente e o acompanhante hospedados na casa.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <CamposHospede
            quarto={quarto}
            onQuartoChange={setQuarto}
            quartoInvalido={erro !== null && !quarto}
          />
          {erro && (
            <p role="alert" className="mt-4 text-sm text-red-600">{erro}</p>
          )}

          <DialogFooter className="mt-6">
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button type="submit" disabled={cadastrando}>
              {cadastrando ? "Salvando..." : "Salvar hóspede"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
