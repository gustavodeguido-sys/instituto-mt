package br.org.maistransplantes.usuarios.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// Corpo do "Redefinir senha" (POST /api/usuarios/{id}/redefinir-senha).
public record SenhaProvisoriaDto(
    @NotBlank
    @Size(min = 8, max = 72, message = "deve ter entre 8 e 72 caracteres")
    String senhaProvisoria
) {
}
