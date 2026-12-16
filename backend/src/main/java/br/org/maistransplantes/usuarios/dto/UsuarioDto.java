package br.org.maistransplantes.usuarios.dto;

import java.util.UUID;

import br.org.maistransplantes.auth.Perfil;
import br.org.maistransplantes.auth.Usuario;

// Nunca inclui o senhaHash: nem o administrador precisa ver.
public record UsuarioDto(
    UUID id,
    String nome,
    String login,
    Perfil perfil,
    boolean ativo,
    boolean trocarSenha
) {
    public static UsuarioDto de(Usuario u) {
        return new UsuarioDto(u.getId(), u.getNome(), u.getLogin(), u.getPerfil(),
                u.isAtivo(), u.isTrocarSenha());
    }
}
