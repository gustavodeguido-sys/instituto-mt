package br.org.maistransplantes.relatorios.exportacao;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.LocalDate;
import java.util.List;

import org.apache.poi.ss.usermodel.Cell;
import org.apache.poi.ss.usermodel.CellStyle;
import org.apache.poi.ss.usermodel.Font;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.util.WorkbookUtil;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Component;

import br.org.maistransplantes.relatorios.enums.FormatoRelatorio;
import br.org.maistransplantes.relatorios.fontes.TabelaRelatorio;

@Component 
public class ExportadorXlsx implements Exportador {
    @Override 
    public FormatoRelatorio formato() {
        return FormatoRelatorio.XLSX;
    }

    @Override 
    public byte[] exportar(TabelaRelatorio tabela) {
        try (var planilha = new XSSFWorkbook(); var saida = new ByteArrayOutputStream()) {
            Sheet aba =
            planilha.createSheet(WorkbookUtil.createSafeSheetName(tabela.titulo()));
            Font negrito = 
            planilha.createFont();
            negrito.setBold(true);

            CellStyle estiloCabecalho =
            planilha.createCellStyle();
            estiloCabecalho.setFont(negrito);

            Row cabecalho = 
            aba.createRow(0);
            List<String> colunas = tabela.colunas();

            for (int i = 0; i < colunas.size(); i++) {
                Cell celula = cabecalho.createCell(i);
                celula.setCellValue(colunas.get(i));
                celula.setCellStyle(estiloCabecalho);
            }
            aba.createFreezePane(0, 1);

            // Estilo de data criado uma vez só, fora do loop: o Excel tem limite de estilos
            // por arquivo, e criar um por célula estoura esse limite em relatórios grandes.
            // A célula guarda a data de verdade; o formato só muda como ela aparece.
            CellStyle estiloData = planilha.createCellStyle();
            estiloData.setDataFormat(planilha.getCreationHelper().createDataFormat().getFormat("dd/mm/yyyy"));

            // Linhas de dados: começam na linha 1, logo abaixo do cabeçalho.
            List<List<Object>> linhas = tabela.linhas();
            for (int i = 0; i < linhas.size(); i++) {
                Row linha = aba.createRow(i + 1);
                List<Object> valores = linhas.get(i);
                for (int j = 0; j < valores.size(); j++) {
                    Cell celula = linha.createCell(j);
                    // switch com pattern matching (Java 21): escolhe o setCellValue certo pelo
                    // tipo do valor, para números continuarem sendo números no Excel (somáveis).
                    // O "case null" é obrigatório: sem ele, um valor nulo lança NullPointerException.
                    switch (valores.get(j)) {
                        case null -> celula.setBlank();
                        case Number n -> celula.setCellValue(n.doubleValue());
                        case Boolean b -> celula.setCellValue(b);
                        case LocalDate d -> {
                            celula.setCellValue(d);
                            celula.setCellStyle(estiloData);
                        }
                        case Object o -> celula.setCellValue(o.toString());
                    }
                }
            }

            // Ajusta a largura de cada coluna ao conteúdo (feito no fim, com os dados já escritos).
            for (int i = 0; i < colunas.size(); i++) {
                aba.autoSizeColumn(i);
            }

            planilha.write(saida);
            return saida.toByteArray();
        } catch (IOException e) {
            // O close() automático do try-with-resources declara IOException (checked).
            // UncheckedIOException "embrulha" a exceção para a interface Exportador
            // não precisar declarar throws IOException.
            throw new UncheckedIOException("Falha ao gerar o relatório em XLSX", e);
        }
    }
    
}
