package br.org.maistransplantes.auth;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

public interface UsuarioRepository extends JpaRepository<Usuario, UUID> {
    Optional<Usuario> findByLogin(String login);

    boolean existsByLogin(String login);

    // Lista da tela de usuários, em ordem alfabética.
    List<Usuario> findAllByOrderByNomeAsc();

    // Quantos administradores ativos existem: o sistema nunca pode ficar sem nenhum.
    long countByPerfilAndAtivoTrue(Perfil perfil);
}
