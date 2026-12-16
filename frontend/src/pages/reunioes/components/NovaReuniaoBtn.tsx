import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";
import { agendarReuniao } from "@/services/ReuniaoService";
import { useState, type FormEvent } from "react";
import { lerFormReuniao } from "../utils";
import { CamposReuniao } from "./CamposReuniao";

interface NovaReuniaoProps {
    className?: string;
    onAgendada?: () => void;
}

export default function NovaReuniaoBtn({ className, onAgendada }: NovaReuniaoProps) {
    const [open, setOpen] = useState(false)
    const [agendando, setAgendando] = useState(false)
    const [erro, setErro] = useState<string | null>(null)

    // Ao abrir ou fechar, limpa o erro da tentativa anterior (os campos já recomeçam
    // vazios porque o conteúdo do Dialog é desmontado ao fechar).
    const handleOpenChange = (aberto: boolean) => {
        setOpen(aberto)
        setErro(null)
    }

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        // Reunião nova: ainda sem participantes (o formulário não tem essa escolha).
        const dados = lerFormReuniao(event.currentTarget, [])

        setAgendando(true)
        setErro(null)
        try {
            await agendarReuniao(dados)
            onAgendada?.()
            setOpen(false)
        } catch (e) {
            setErro(e instanceof Error ? e.message : 'Não foi possível agendar a reunião.')
        } finally {
            setAgendando(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={handleOpenChange}>
            <DialogTrigger
                render={<Button type="button" className={className} />}
            >
                Nova reunião
            </DialogTrigger>

            <DialogContent className="sm:max-w-lg">
                <form onSubmit={handleSubmit}>
                    <DialogHeader>
                        <DialogTitle className="font-bold">Agendar nova reunião</DialogTitle>
                        <DialogDescription>Organize o próximo encontro entre os gestores da casa</DialogDescription>
                    </DialogHeader>

                    <CamposReuniao />

                    {erro && (
                        <p role="alert" className="mt-4 text-sm text-red-600">{erro}</p>
                    )}

                    <DialogFooter className="mt-6">
                        <DialogClose render={<Button type="button" variant="outline" />}>
                            Cancelar
                        </DialogClose>
                        <Button type="submit" disabled={agendando}>
                            {agendando ? "Agendando..." : "Agendar"}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    )
}
