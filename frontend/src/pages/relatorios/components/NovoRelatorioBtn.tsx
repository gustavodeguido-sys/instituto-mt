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
import { Field, FieldGroup } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label";
import { gerarRelatorio } from "@/services/RelatoriosService";
import type { CategoriaId, FormatoRelatorio } from "@/types/categorias";
import { CATEGORIAS } from "../categorias";

interface NovoRelatorioBtnProps {
  className?: string;
  categoriaInicial?: CategoriaId; // já vem marcada quando aberto dentro de uma categoria
  onGerado?: () => void; // avisa a página para buscar a lista de novo
}

// <select> nativo com o visual dos Inputs do shadcn.
const classeSelect = `h-9 w-full rounded-lg border border-input bg-white px-3 text-sm
  shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3
  focus-visible:ring-ring/50`;

// O que o backend já sabe gerar: cada categoria precisa de uma FonteRelatorio e cada
// formato de um Exportador no back. As demais opções aparecem desabilitadas como
// "em breve". Ao criar uma fonte/exportador novo no back, basta incluí-lo aqui.
// Hoje existem FonteHospedagem, FonteCompras, FonteLimpezaHigiene e FonteCaptacaoEmpresas;
// estoque de alimentos e atividades ainda não têm tabela nem fonte no backend.
const CATEGORIAS_DISPONIVEIS: CategoriaId[] = [
  "hospedagem",
  "compras",
  "limpeza-higiene",
  "captacao-empresas",
];
const FORMATOS_DISPONIVEIS: FormatoRelatorio[] = ["xlsx"];

const formatos: { valor: FormatoRelatorio; label: string }[] = [
  { valor: "xlsx", label: "Planilha (XLSX)" },
  { valor: "pdf", label: "PDF" },
];

export default function NovoRelatorioBtn({
  className,
  categoriaInicial,
  onGerado,
}: NovoRelatorioBtnProps) {
  // useState: controla se o modal está aberto. O Dialog avisa as mudanças
  // (clicar fora, ESC, botão fechar) via onOpenChange, que atualiza este estado.
  const [open, setOpen] = useState(false);

  // useState: trava o botão "Gerar" enquanto o pedido está sendo enviado,
  // evitando que um clique duplo gere o mesmo relatório duas vezes.
  const [enviando, setEnviando] = useState(false);

  // useState: mensagem de erro do backend (ex.: "A data de fim não pode vir antes…").
  const [erro, setErro] = useState<string | null>(null);

  // Categoria marcada ao abrir: a da página atual, se o back já souber gerá-la;
  // senão, a primeira disponível (evita abrir o modal numa opção desabilitada).
  const categoriaPadrao =
    categoriaInicial && CATEGORIAS_DISPONIVEIS.includes(categoriaInicial)
      ? categoriaInicial
      : CATEGORIAS_DISPONIVEIS[0];

  // Ao abrir ou fechar, limpa o erro da tentativa anterior.
  const handleOpenChange = (aberto: boolean) => {
    setOpen(aberto);
    setErro(null);
  };

  // Lê os campos do formulário e pede ao service para gerar o arquivo.
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    setEnviando(true);
    setErro(null);
    try {
      await gerarRelatorio({
        categoria: form.get("categoria") as CategoriaId,
        periodoInicio: form.get("periodoInicio") as string,
        periodoFim: form.get("periodoFim") as string,
        formato: form.get("formato") as FormatoRelatorio,
      });
      onGerado?.();
      handleOpenChange(false);
    } catch (e) {
      // O api() já transforma o ProblemDetail do back em Error com o "detail".
      setErro(e instanceof Error ? e.message : "Não foi possível gerar o relatório.");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button type="button" className={className}>
            <Plus />
            Novo relatório
          </Button>
        }
      />

      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-bold">Novo relatório</DialogTitle>
          <DialogDescription>
            Escolha a categoria e o período para gerar o arquivo do relatório.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <FieldGroup>
            <Field>
              <Label htmlFor="relatorio-categoria">Categoria</Label>
              <select
                id="relatorio-categoria"
                name="categoria"
                defaultValue={categoriaPadrao}
                className={classeSelect}
              >
                {CATEGORIAS.map((categoria) => {
                  const disponivel = CATEGORIAS_DISPONIVEIS.includes(categoria.id);
                  return (
                    <option key={categoria.id} value={categoria.id} disabled={!disponivel}>
                      {categoria.titulo}
                      {disponivel ? "" : " (em breve)"}
                    </option>
                  );
                })}
              </select>
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field>
                <Label htmlFor="relatorio-inicio">Início do período</Label>
                <Input id="relatorio-inicio" name="periodoInicio" type="date" required />
              </Field>

              <Field>
                <Label htmlFor="relatorio-fim">Fim do período</Label>
                <Input id="relatorio-fim" name="periodoFim" type="date" required />
              </Field>
            </div>

            <Field>
              <Label htmlFor="relatorio-formato">Formato do arquivo</Label>
              <select
                id="relatorio-formato"
                name="formato"
                defaultValue={FORMATOS_DISPONIVEIS[0]}
                className={classeSelect}
              >
                {formatos.map(({ valor, label }) => {
                  const disponivel = FORMATOS_DISPONIVEIS.includes(valor);
                  return (
                    <option key={valor} value={valor} disabled={!disponivel}>
                      {label}
                      {disponivel ? "" : " (em breve)"}
                    </option>
                  );
                })}
              </select>
            </Field>
          </FieldGroup>

          {erro && (
            <p role="alert" className="mt-4 text-sm text-red-600">
              {erro}
            </p>
          )}

          <DialogFooter className="mt-6">
            <DialogClose render={<Button type="button" variant="outline" />}>
              Cancelar
            </DialogClose>
            <Button type="submit" disabled={enviando}>
              {enviando ? "Gerando..." : "Gerar relatório"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
