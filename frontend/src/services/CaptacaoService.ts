import { api } from "@/lib/api";
import type { ContatoEmpresa, NovoContatoEmpresa } from "@/types/captacao";

export async function buscarContatoEmpresas(mes: string): Promise<ContatoEmpresa[]> {
    return api<ContatoEmpresa[]>(`/captacao?mes=${mes}`)
}

export async function registrarContaEmpresa(dados: NovoContatoEmpresa): Promise<void> {
    await api('/captacao', { method: 'POST', body: JSON.stringify(dados)})
}