package br.org.maistransplantes.usuarios.dto;

import br.org.maistransplantes.auth.Perfil;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Corpo do cadastro (POST /api/usuarios): os mesmos campos da edição + a senha
// provisória, que a pessoa será obrigada a trocar no primeiro acesso.
public record NovoUsuarioDto(
    @NotBlank @Size(max = 150)
    String nome,

    @NotBlank @Size(min = 3, max = 150)
    @Pattern(regexp = "\\s*\\S+\\s*", message = "não pode ter espaços")
    String login,

    @NotNull
    Perfil perfil,

    @NotBlank
    @Size(min = 8, max = 72, message = "deve ter entre 8 e 72 caracteres")
    String senhaProvisoria
) {
}
