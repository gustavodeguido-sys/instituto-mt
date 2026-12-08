import { api } from "@/lib/api";
import type { ResumoDashboard } from "@/types/dashboard";

// Cards, hospedagens atuais e próximas chegadas da tela Resumo.
export async function buscarResumo(): Promise<ResumoDashboard> {
    return api<ResumoDashboard>('/dashboard/resumo')
}
