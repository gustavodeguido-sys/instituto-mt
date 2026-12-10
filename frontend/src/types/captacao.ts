export type RespostaEmpresa = 'aguardando' | 'aceitou' | 'recusou' | 'sem-resposta'

export interface ContatoEmpresa {
    id: string;
    empresa: string;
    responsavel: string | null;
    email: string | null;
    telefone: string | null;
    dataContato: string;
    resposta: RespostaEmpresa;
    observacoes: string | null;
}

export type NovoContatoEmpresa = Omit<ContatoEmpresa, 'id'>