import { api, CHAVE_TOKEN } from "@/lib/api";
import type { Login, Token } from "@/types/auth";

// POST /api/auth/login → guarda o JWT para o api() anexar nas próximas chamadas.
export async function entrar(dados: Login): Promise<Token> {
    // Apaga o token antigo antes: um Bearer vencido faria o Spring recusar até o login.
    localStorage.removeItem(CHAVE_TOKEN)
    const resposta = await api<Token>('/auth/login', { method: 'POST', body: JSON.stringify(dados) });
    localStorage.setItem(CHAVE_TOKEN, resposta.token)

    return resposta;
}

export function sair(): void {
    localStorage.removeItem(CHAVE_TOKEN)
}

// Há um token guardado e ele ainda não venceu? Usado pelo AppLayout para barrar
// as telas internas. Lê o "exp" de dentro do próprio JWT, assim não precisamos
// guardar o expiraEm numa segunda chave do localStorage.
// Atenção: isto só confere a validade, não a assinatura; quem garante a
// segurança de verdade é o backend, que recusa (401) qualquer token adulterado.
export function estaAutenticado(): boolean {
    const token = localStorage.getItem(CHAVE_TOKEN)
    if (!token) return false

    try {
        // JWT = cabeçalho.payload.assinatura, cada parte em base64url.
        // atob() entende base64 comum: trocamos - e _ pelos equivalentes + e /.
        const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
        const { exp } = JSON.parse(atob(payload)) as { exp?: number }
        // exp vem em segundos desde 1970; Date.now() em milissegundos.
        return typeof exp === 'number' && exp * 1000 > Date.now()
    } catch {
        // Token corrompido (editado à mão, formato estranho): trata como deslogado.
        return false
    }
}