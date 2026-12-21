// Helpers de data compartilhados entre módulos.

// 'AAAA-MM-DD' (formato da API) → 'DD/MM/AAAA' (exibição).
// Quebra a string em vez de usar new Date('2026-12-09'): o Date leria a data em UTC,
// e no fuso de Brasília ela voltaria para o dia anterior (08/12 às 21h).
export function formatarData(iso: string) {
  const [ano, mes, dia] = iso.split('-')
  return `${dia}/${mes}/${ano}`
}

// Data de hoje no fuso do computador, em 'AAAA-MM-DD' (ex.: para o `max` de um
// <input type="date">). Não usa toISOString(): ela converte para UTC e, depois das 21h
// em Brasília, já devolveria o dia seguinte.
export function hojeIso() {
  const hoje = new Date()
  const mes = String(hoje.getMonth() + 1).padStart(2, '0')
  const dia = String(hoje.getDate()).padStart(2, '0')
  return `${hoje.getFullYear()}-${mes}-${dia}`
}
