package br.org.maistransplantes.usuarios.dto;

import br.org.maistransplantes.auth.Perfil;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Corpo da edição (PUT /api/usuarios/{id}): os dados que o administrador pode corrigir.
public record DadosUsuarioDto(
    @NotBlank @Size(max = 150)
    String nome,

    // \S+: o ID de acesso é uma palavra só (ex.: "maria.souza"), sem espaços no meio.
    @NotBlank @Size(min = 3, max = 150)
    @Pattern(regexp = "\\s*\\S+\\s*", message = "não pode ter espaços")
    String login,

    @NotNull
    Perfil perfil
) {
}
