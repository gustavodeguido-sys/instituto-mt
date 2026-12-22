import { useEffect, useState, type FormEvent } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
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
import { PACIENTE_VAZIO, lerFormEstadiaEncerrada, lerFormHospede } from "@/lib/hospedes";
import type { DadosPaciente, NumeroQuarto, PacienteCadastrado } from "@/types/hospedes";
import {
  buscarPacientes,
  cadastrarEstadiaHistorico,
  cadastrarHospede,
} from "@/services/HospedesService";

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
  // Parte do paciente do formulário (controlada: o "Usar cadastro" a preenche).
  const [paciente, setPaciente] = useState<DadosPaciente>(PACIENTE_VAZIO)
  // Pacientes já cadastrados, para sugerir quando alguém volta à casa.
  const [pacientes, setPacientes] = useState<PacienteCadastrado[]>([])
  // useState: "Já saiu da casa". Marcado, o mesmo formulário registra uma estadia que
  // já terminou (vai para o Histórico), em vez de um hóspede que está chegando.
  const [jaSaiu, setJaSaiu] = useState(false)

  // useEffect com [open]: busca a lista sempre que o modal abre (pode ter mudado desde
  // a última vez). Se falhar, o cadastro continua funcionando, só sem sugestões.
  useEffect(() => {
    if (!open) return
    let cancelado = false
    buscarPacientes()
      .then((lista) => { if (!cancelado) setPacientes(lista) })
      .catch(() => { if (!cancelado) setPacientes([]) })
    return () => { cancelado = true }
  }, [open])

  // Ao abrir ou fechar o modal, limpa o erro, o quarto e o paciente do cadastro anterior
  // (os outros inputs recomeçam vazios porque o conteúdo do Dialog é desmontado).
  const handleOpenChange = (aberto: boolean) => {
    setOpen(aberto)
    setErro(null)
    setQuarto(null)
    setPaciente(PACIENTE_VAZIO)
    setJaSaiu(false)
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    // Estadia que já terminou: outro endpoint (POST /hospedes/historico), sem quarto,
    // com data de saída; tipo e situação podem ficar sem informação.
    if (jaSaiu) {
      const dados = lerFormEstadiaEncerrada(event.currentTarget, paciente)
      setCadastrando(true)
      setErro(null)
      try {
        await cadastrarEstadiaHistorico(dados)
        toast.success('Estadia registrada no Histórico.')
        onCadastrado?.()
        handleOpenChange(false)
      } catch (e) {
        // Ex.: "Este paciente já tem uma estadia registrada nesse período." (422)
        setErro(e instanceof Error ? e.message : 'Não foi possível registrar a estadia.')
      } finally {
        setCadastrando(false)
      }
      return
    }

    // O `required` do HTML não vale para o Select do Base UI, então validamos aqui.
    if (!paciente.tipoTransplante) return setErro('Escolha o tipo de transplante.')
    if (!quarto) return setErro('Escolha o quarto do hóspede.')

    // Depois do if acima, o TypeScript já sabe que o tipo não é null.
    const dados = lerFormHospede(event.currentTarget, quarto, {
      ...paciente,
      tipoTransplante: paciente.tipoTransplante,
    })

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

      {/* max-h + overflow: com os campos novos, o formulário pode passar da altura de
          telas menores; aí ele rola por dentro. */}
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="font-bold">Adicionar hóspede</DialogTitle>
          <DialogDescription>
            Cadastre o paciente e o acompanhante. Para quem já passou pela casa, marque
            "Já saiu da casa" e informe a data de saída. Se o paciente já esteve aqui, use
            o cadastro dele quando o nome aparecer.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <CamposHospede
            paciente={paciente}
            onPacienteChange={setPaciente}
            pacientes={pacientes}
            quarto={quarto}
            onQuartoChange={setQuarto}
            quartoInvalido={erro !== null && !jaSaiu && !quarto}
            tipoInvalido={erro !== null && !jaSaiu && !paciente.tipoTransplante}
            jaSaiu={jaSaiu}
            onJaSaiuChange={(marcado) => {
              setJaSaiu(marcado)
              setErro(null)
            }}
          />
          {erro && (
            <p role="alert" className="mt-4 text-sm text-red-600">{erro}</p>
          )}

          <DialogFooter className="mt-6">
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button type="submit" disabled={cadastrando}>
              {cadastrando ? "Salvando..." : jaSaiu ? "Registrar estadia" : "Salvar hóspede"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
