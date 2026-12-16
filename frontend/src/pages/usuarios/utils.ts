// Sem caracteres que se confundem ao ditar ou copiar à mão (0/O, 1/l/I).
const ALFABETO = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'

// Senha provisória sugerida no cadastro e no "Redefinir senha".
// crypto.getRandomValues (e não Math.random): sorteio próprio para senhas.
export function gerarSenhaProvisoria(tamanho = 10): string {
  const sorteio = crypto.getRandomValues(new Uint32Array(tamanho))
  return Array.from(sorteio, (n) => ALFABETO[n % ALFABETO.length]).join('')
}
