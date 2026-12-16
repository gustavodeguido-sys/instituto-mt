// Contrato com /api/usuarios (só administradores). Espelha os DTOs do pacote
// br.org.maistransplantes.usuarios no backend. A senha nunca vem nas respostas.

// 'admin' também gerencia usuários; 'usuario' usa o resto do sistema.
export type Perfil = 'admin' | 'usuario'

export interface Usuario {
  id: string
  nome: string
  // O "ID" que a pessoa digita na tela de login (ex.: "maria.souza").
  login: string
  perfil: Perfil
  // false = desativado: não consegue mais entrar, mas continua no histórico.
  ativo: boolean
  // true = senha provisória, ainda não trocada pela própria pessoa.
  trocarSenha: boolean
}

// Corpo da edição: o que o administrador pode corrigir.
export type DadosUsuario = Pick<Usuario, 'nome' | 'login' | 'perfil'>

// Corpo do cadastro: a pessoa troca a senha provisória no primeiro acesso.
export interface NovoUsuario extends DadosUsuario {
  senhaProvisoria: string
}
