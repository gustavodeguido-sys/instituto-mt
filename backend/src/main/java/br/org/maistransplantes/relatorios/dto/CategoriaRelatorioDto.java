package br.org.maistransplantes.relatorios.dto;

import java.time.LocalDate;

import br.org.maistransplantes.relatorios.enums.CategoriaRelatorio;

public record CategoriaRelatorioDto(
    CategoriaRelatorio id,
    long totalRelatorios,
    LocalDate atualizadoEm,
    DestaqueCategoriaDto destaque
) {
    
}
