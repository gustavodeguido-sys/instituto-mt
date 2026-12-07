package br.org.maistransplantes.relatorios.dto;

// Tudo que o controller precisa para montar a resposta de download:
// o conteúdo do arquivo e os dados dos cabeçalhos (nome e tipo).
// Não vira JSON: o controller devolve os bytes direto no corpo da resposta.
public record DownloadRelatorio(
    String nomeArquivo,   // ex.: "hospedagem - 01-10-2026 a 31-10-2026.xlsx"
    String tipoMime,      // vai no Content-Type
    byte[] bytes
) {
}
