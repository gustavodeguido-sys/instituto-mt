import type { Perfil } from './usuarios'

export interface Login {
    login: string
    senha: string
}

export interface Token {
    token: string
    expiraEm: string
}

export interface TrocaSenha {
    senhaAtual: string
    novaSenha: string
}

// Quem está logado, lido de dentro do JWT (claims gravados pelo AuthService do backend).
export interface Sessao {
    id: string
    nome: string
    perfil: Perfil
    // true = senha provisória: só a tela de troca de senha fica liberada.
    trocarSenha: boolean
}
