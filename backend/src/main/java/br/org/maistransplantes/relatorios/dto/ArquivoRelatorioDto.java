package br.org.maistransplantes.relatorios.dto;

import java.time.LocalDate;
import java.util.UUID;

import br.org.maistransplantes.relatorios.ArquivoRelatorio;
import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;
import br.org.maistransplantes.relatorios.enums.FormatoRelatorio;

public record ArquivoRelatorioDto(
    UUID id,
    String nome,
    CategoriaRelatorio categoria,
    FormatoRelatorio formato,
    int tamanhoKb,
    LocalDate periodoInicio,
    LocalDate periodoFim,
    String geradoPor,
    String url
) {
    public static ArquivoRelatorioDto de(ArquivoRelatorio a) {
        return new ArquivoRelatorioDto(a.getId(), a.getNome()
                    , a.getCategoria(), a.getFormato(), a.getTamanhoKb(),
                    a.getPeriodoInicio(), a.getPeriodoFim(), a.getGeradoPor(), 
                    "/api/relatorios/" + a.getId() + "/download"
                    );
    }
    
}
