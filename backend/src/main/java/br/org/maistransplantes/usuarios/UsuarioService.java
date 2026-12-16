package br.org.maistransplantes.usuarios;

import java.util.List;
import java.util.UUID;

import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.org.maistransplantes.auth.AuthService;
import br.org.maistransplantes.auth.Perfil;
import br.org.maistransplantes.auth.Usuario;
import br.org.maistransplantes.auth.UsuarioRepository;
import br.org.maistransplantes.common.RecursoNaoEncontradoException;
import br.org.maistransplantes.common.RegraNegocioException;
import br.org.maistransplantes.usuarios.dto.DadosUsuarioDto;
import br.org.maistransplantes.usuarios.dto.NovoUsuarioDto;
import br.org.maistransplantes.usuarios.dto.UsuarioDto;

/**
 * Gestão de usuários, feita por um administrador. Ninguém é apagado: quem sai da
 * gestão é desativado (não consegue mais entrar, mas o histórico fica).
 *
 * Regras que evitam "trancar todo mundo para fora":
 * - o administrador não muda o próprio perfil nem desativa a si mesmo;
 * - o último administrador ativo não pode deixar de ser administrador nem ser desativado.
 */
@Service
public class UsuarioService {
    private final UsuarioRepository repository;
    private final PasswordEncoder passwordEncoder;

    public UsuarioService(UsuarioRepository repository, PasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional(readOnly = true)
    public List<UsuarioDto> listar() {
        return repository.findAllByOrderByNomeAsc().stream().map(UsuarioDto::de).toList();
    }

    @Transactional
    public UsuarioDto cadastrar(NovoUsuarioDto dto) {
        String login = AuthService.normalizarLogin(dto.login());
        garantirLoginLivre(login);

        Usuario usuario = new Usuario();
        usuario.setNome(dto.nome().strip());
        usuario.setLogin(login);
        usuario.setPerfil(dto.perfil());
        usuario.setSenhaHash(passwordEncoder.encode(dto.senhaProvisoria()));
        // Senha definida pelo administrador: a pessoa escolhe a própria no 1º acesso.
        usuario.setTrocarSenha(true);

        return UsuarioDto.de(repository.save(usuario));
    }

    @Transactional
    public UsuarioDto atualizar(UUID id, DadosUsuarioDto dto, UUID idQuemPediu) {
        Usuario usuario = buscar(id);

        String login = AuthService.normalizarLogin(dto.login());
        if (!login.equals(usuario.getLogin())) garantirLoginLivre(login);

        if (dto.perfil() != usuario.getPerfil()) {
            if (id.equals(idQuemPediu)) {
                throw new RegraNegocioException(
                        "Você não pode mudar o seu próprio perfil. Peça a outro administrador.");
            }
            if (usuario.getPerfil() == Perfil.ADMIN) garantirOutroAdminAtivo(usuario);
        }

        usuario.setNome(dto.nome().strip());
        usuario.setLogin(login);
        usuario.setPerfil(dto.perfil());
        return UsuarioDto.de(usuario);
    }

    @Transactional
    public void desativar(UUID id, UUID idQuemPediu) {
        if (id.equals(idQuemPediu)) {
            throw new RegraNegocioException("Você não pode desativar a sua própria conta.");
        }
        Usuario usuario = buscar(id);
        if (usuario.getPerfil() == Perfil.ADMIN) garantirOutroAdminAtivo(usuario);
        usuario.setAtivo(false);
    }

    @Transactional
    public void reativar(UUID id) {
        buscar(id).setAtivo(true);
    }

    // O administrador define uma senha provisória para quem esqueceu a sua.
    // Para a própria senha existe o "Alterar senha" (POST /api/auth/trocar-senha),
    // que pede a senha atual.
    @Transactional
    public void redefinirSenha(UUID id, String senhaProvisoria, UUID idQuemPediu) {
        if (id.equals(idQuemPediu)) {
            throw new RegraNegocioException("Para mudar a sua própria senha, use \"Alterar senha\" no menu.");
        }
        Usuario usuario = buscar(id);
        usuario.setSenhaHash(passwordEncoder.encode(senhaProvisoria));
        usuario.setTrocarSenha(true);
    }

    private Usuario buscar(UUID id) {
        return repository.findById(id)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));
    }

    private void garantirLoginLivre(String login) {
        if (repository.existsByLogin(login)) {
            throw new RegraNegocioException("Já existe um usuário com o ID \"" + login + "\".");
        }
    }

    // Chamada antes de tirar um administrador de cena (rebaixar ou desativar).
    // Se ele está ativo e é o único, o sistema ficaria sem ninguém para gerenciar usuários.
    private void garantirOutroAdminAtivo(Usuario admin) {
        if (admin.isAtivo() && repository.countByPerfilAndAtivoTrue(Perfil.ADMIN) <= 1) {
            throw new RegraNegocioException("O sistema precisa de pelo menos um administrador ativo.");
        }
    }
}
