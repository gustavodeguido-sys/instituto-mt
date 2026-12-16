package br.org.maistransplantes.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

// max = 72: o BCrypt só considera os primeiros 72 bytes da senha; aceitar mais daria
// a falsa impressão de que o resto também conta.
public record TrocaSenhaDto(
    @NotBlank String senhaAtual,

    @NotBlank
    @Size(min = 8, max = 72, message = "deve ter entre 8 e 72 caracteres")
    String novaSenha
) {
}
