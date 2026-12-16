import { api } from "@/lib/api";
import type { Reuniao, NovaReuniao, ReuniaoPassada } from "@/types/reunioes";

export async function buscarReunioes(): Promise<Reuniao[]>  {
    return api<Reuniao[]>('/reunioes')  
}
export async function buscarReunioesPassadas(limite = 5): Promise<ReuniaoPassada[]> {
    return api<ReuniaoPassada[]>(`/reunioes/passadas?limite=${limite}`)
}

export async function agendarReuniao(dados: NovaReuniao): Promise<void> {
    await api('/reunioes', { method: 'POST', body: JSON.stringify(dados) })
}

// PUT: manda a reunião inteira, que substitui a gravada (inclusive pauta e participantes).
export async function atualizarReuniao(id: string, dados: NovaReuniao): Promise<Reuniao> {
    return api<Reuniao>(`/reunioes/${id}`, { method: 'PUT', body: JSON.stringify(dados) })
}