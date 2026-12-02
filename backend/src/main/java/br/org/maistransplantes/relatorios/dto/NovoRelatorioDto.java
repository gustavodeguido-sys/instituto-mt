package br.org.maistransplantes.relatorios.dto;

import java.time.LocalDate;

import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;
import br.org.maistransplantes.relatorios.enums.FormatoRelatorio;
import jakarta.validation.constraints.NotNull;

public record NovoRelatorioDto(
    @NotNull CategoriaRelatorio categoria,
    @NotNull LocalDate periodoInicio,
    @NotNull LocalDate periodoFim,
    @NotNull FormatoRelatorio formato 
) {
    
}
