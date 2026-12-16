import { api, CHAVE_TOKEN } from "@/lib/api";
import type { Login, Sessao, Token, TrocaSenha } from "@/types/auth";

// POST /api/auth/login → guarda o JWT para o api() anexar nas próximas chamadas.
export async function entrar(dados: Login): Promise<Token> {
    // Apaga o token antigo antes: um Bearer vencido faria o Spring recusar até o login.
    localStorage.removeItem(CHAVE_TOKEN)
    const resposta = await api<Token>('/auth/login', { method: 'POST', body: JSON.stringify(dados) });
    localStorage.setItem(CHAVE_TOKEN, resposta.token)

    return resposta;
}

// POST /api/auth/trocar-senha → o backend devolve um token novo (o antigo ainda dizia
// "senha provisória" e continuaria barrado), que substitui o guardado.
export async function trocarSenha(dados: TrocaSenha): Promise<void> {
    const resposta = await api<Token>('/auth/trocar-senha', { method: 'POST', body: JSON.stringify(dados) })
    localStorage.setItem(CHAVE_TOKEN, resposta.token)
}

export function sair(): void {
    localStorage.removeItem(CHAVE_TOKEN)
}

// Quem está logado, lido de dentro do próprio JWT: id (sub), nome, perfil e se a
// senha é provisória. null = sem token, token vencido ou corrompido.
// Atenção: isto só lê o token, não confere a assinatura; quem garante a segurança
// de verdade é o backend, que recusa (401/403) token adulterado ou sem permissão.
// Aqui o perfil só decide o que MOSTRAR (ex.: o item "Usuários" do menu).
export function lerSessao(): Sessao | null {
    const token = localStorage.getItem(CHAVE_TOKEN)
    if (!token) return null

    try {
        // JWT = cabeçalho.payload.assinatura, cada parte em base64url.
        // atob() entende base64 comum: trocamos - e _ pelos equivalentes + e /.
        const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
        // atob devolve bytes "crus": TextDecoder remonta os acentos (UTF-8) do nome.
        const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0))
        const claims = JSON.parse(new TextDecoder().decode(bytes)) as {
            sub?: string
            nome?: string
            perfil?: Sessao['perfil']
            trocarSenha?: boolean
            exp?: number
        }

        // exp vem em segundos desde 1970; Date.now() em milissegundos.
        if (typeof claims.exp !== 'number' || claims.exp * 1000 <= Date.now()) return null
        // Token de antes dos perfis existirem: o backend recusaria tudo (403), então
        // tratamos como deslogado para a pessoa entrar de novo e ganhar um token novo.
        if (!claims.sub || !claims.perfil) return null

        return {
            id: claims.sub,
            nome: claims.nome ?? '',
            perfil: claims.perfil,
            trocarSenha: claims.trocarSenha === true,
        }
    } catch {
        // Token corrompido (editado à mão, formato estranho): trata como deslogado.
        return null
    }
}
