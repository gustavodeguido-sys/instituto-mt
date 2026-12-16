package br.org.maistransplantes.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/**
 * Resolve o "ovo e a galinha" de um banco novo (produção): sem nenhum usuário,
 * ninguém consegue entrar para cadastrar o primeiro.
 *
 * ApplicationRunner: roda uma vez, logo depois que o Spring sobe (e depois do Flyway).
 * Se a tabela usuario estiver vazia e as variáveis ADMIN_INICIAL_LOGIN e
 * ADMIN_INICIAL_SENHA existirem, cria um administrador com elas. A senha nasce
 * provisória (trocarSenha=true): no 1º acesso ele escolhe outra, e a que ficou na
 * configuração do servidor deixa de valer. Com qualquer usuário já cadastrado,
 * não faz nada.
 */
@Component
public class AdminInicial implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminInicial.class);

    private final UsuarioRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final String login;
    private final String senha;
    private final String nome;

    public AdminInicial(UsuarioRepository repository, PasswordEncoder passwordEncoder,
            @Value("${admin-inicial.login:}") String login,
            @Value("${admin-inicial.senha:}") String senha,
            @Value("${admin-inicial.nome:Administrador}") String nome) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.login = login;
        this.senha = senha;
        this.nome = nome;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (repository.count() > 0) return;

        if (login.isBlank() || senha.isBlank()) {
            log.warn("Nenhum usuário cadastrado. Defina ADMIN_INICIAL_LOGIN e ADMIN_INICIAL_SENHA "
                    + "e reinicie o backend para criar o primeiro administrador.");
            return;
        }

        Usuario admin = new Usuario();
        admin.setNome(nome);
        admin.setLogin(AuthService.normalizarLogin(login));
        admin.setSenhaHash(passwordEncoder.encode(senha));
        admin.setPerfil(Perfil.ADMIN);
        admin.setTrocarSenha(true);
        repository.save(admin);

        log.info("Administrador inicial \"{}\" criado. A senha deverá ser trocada no primeiro acesso.",
                admin.getLogin());
    }
}
