package br.org.maistransplantes.auth.dto;

import java.time.Instant;

public record TokenDto(
    String token,
    Instant expiraEm
) {
    
}
