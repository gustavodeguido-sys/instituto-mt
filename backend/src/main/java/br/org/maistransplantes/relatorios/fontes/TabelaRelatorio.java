package br.org.maistransplantes.relatorios.fontes;

import java.util.List;

// Resultado neutro de uma fonte: título, cabeçalho e linhas. Quem gera o arquivo
// (PDF, planilha…) só lê esta estrutura, sem saber de onde os dados vieram.
// Cada linha deve ter o mesmo número de valores que "colunas".
public record TabelaRelatorio(String titulo, List<String> colunas, List<List<Object>> linhas) {
}
