package br.org.maistransplantes.hospedes.dto;

import java.time.LocalDate;

// Corpo (opcional) do POST /api/hospedes/{id}/saida. Espelha RegistrarSaida de
// frontend/src/types/hospedes.ts.
// dataSaida null (ou corpo ausente, como numa versão antiga do front ainda aberta) = hoje.
public record RegistrarSaidaDto(LocalDate dataSaida) {}
