// Helpers de texto compartilhados entre módulos.

// Remove acentos e caixa alta para a busca achar "joao" em "João".
// NFD separa a letra do acento ("ã" → "a" + "~"); o intervalo \u0300-\u036f são
// esses acentos soltos, que o replace apaga.
export function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}
