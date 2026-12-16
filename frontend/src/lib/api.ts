// Chave do localStorage onde o JWT fica guardado. Mora aqui, e não no AuthService,
// porque o AuthService já importa este arquivo: assim evitamos import circular.
export const CHAVE_TOKEN = "@App:token";

// Parte comum de toda chamada ao backend: prefixa /api (o proxy do Vite manda para o
// backend em dev), anexa o token e transforma resposta de erro em exceção.
// Devolve a Response crua: api() lê como JSON, baixarArquivo() lê como arquivo.
async function requisitar(caminho: string, init?: RequestInit): Promise<Response> {
    // new Headers(): aceita objeto, array ou Headers. O spread ({...}) perderia os
    // valores quando o chamador passa um objeto Headers.
    const headers = new Headers(init?.headers)
    if (!headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

    // O Spring (oauth2ResourceServer) lê exatamente este formato: "Bearer <token>".
    const token = localStorage.getItem(CHAVE_TOKEN)
    if (token) headers.set('Authorization', `Bearer ${token}`)

    const res = await fetch(`/api${caminho}`, { ...init, headers })

    // 401 com token enviado = sessão vencida ou token inválido: limpa e volta ao login.
    // Sem token (ex.: senha errada no login), o 401 só vira erro normal logo abaixo.
    if (res.status === 401 && token) {
        localStorage.removeItem(CHAVE_TOKEN)
        window.location.assign('/')
    }

    if (!res.ok) {
        const problema = await res.json().catch(() => null)
        throw new Error(problema?.detail ?? `Erro ${res.status} em ${caminho}`)
    }

    return res
}

// Wrapper usado por todos os services para chamadas que trocam JSON.
export async function api<T>(caminho: string, init?: RequestInit): Promise<T> {
    const res = await requisitar(caminho, init)

    // Algumas respostas não têm corpo (204 No Content, ou 201 Created de um POST
    // void, como o de lançamentos): res.json() nelas lançaria erro. Por isso lemos
    // como texto e só convertemos para JSON se veio alguma coisa.
    const texto = await res.text()
    return (texto ? JSON.parse(texto) : undefined) as T
}

// Baixa um arquivo do backend (relatório, planilha) e abre o "salvar" do navegador.
// Por que não um <a href="/api/..." download>? Link comum não passa por aqui, então
// vai SEM o cabeçalho Authorization e o Spring responde 401. Com fetch + blob o token
// vai junto, e um erro do backend vira exceção em vez de abrir uma página de erro.
export async function baixarArquivo(caminho: string, nomePadrao: string): Promise<void> {
    const res = await requisitar(caminho)

    // blob: o corpo da resposta como "arquivo em memória".
    const arquivo = await res.blob()
    // createObjectURL dá um endereço temporário para esse blob; um <a download>
    // apontando para ele, clicado via código, dispara o "salvar arquivo" do navegador.
    const url = URL.createObjectURL(arquivo)
    const link = document.createElement('a')
    link.href = url
    link.download = nomeDoArquivo(res.headers.get('Content-Disposition')) ?? nomePadrao
    link.click()
    // Libera a memória do blob depois que o clique já foi processado.
    URL.revokeObjectURL(url)
}

// Lê o nome do arquivo que o backend manda no cabeçalho Content-Disposition.
// O Spring usa filename*=UTF-8''nome%20codificado quando o nome tem acento/espaço,
// e filename="nome" no caso simples; tentamos os dois, nessa ordem.
function nomeDoArquivo(cabecalho: string | null): string | null {
    if (!cabecalho) return null
    const codificado = /filename\*=UTF-8''([^;]+)/i.exec(cabecalho)
    if (codificado) return decodeURIComponent(codificado[1])
    const simples = /filename="?([^";]+)"?/i.exec(cabecalho)
    return simples ? simples[1] : null
}
