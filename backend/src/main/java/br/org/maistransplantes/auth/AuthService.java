package br.org.maistransplantes.auth;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Locale;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import br.org.maistransplantes.auth.dto.LoginDto;
import br.org.maistransplantes.auth.dto.TokenDto;
import br.org.maistransplantes.auth.dto.TrocaSenhaDto;
import br.org.maistransplantes.common.CredenciaisInvalidasException;
import br.org.maistransplantes.common.RecursoNaoEncontradoException;
import br.org.maistransplantes.common.RegraNegocioException;


@Service
public class AuthService {
    // Nomes dos claims do JWT. O SecurityConfig lê os dois para decidir o que a pessoa
    // pode acessar, e o front (AuthService.ts) lê para montar o menu e os redirecionamentos.
    public static final String CLAIM_PERFIL = "perfil";
    public static final String CLAIM_TROCAR_SENHA = "trocarSenha";

    private final UsuarioRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final long horasDeValidade;

    public AuthService(UsuarioRepository repository, PasswordEncoder passwordEncoder,
            JwtEncoder jwtEncoder, @Value("${jwt.validade-horas:8}") long horasDeValidade) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.horasDeValidade = horasDeValidade;
    }

    // Mesma regra do CHECK da tabela (V5): login sempre minúsculo e sem espaços nas pontas.
    public static String normalizarLogin(String login) {
        return login.toLowerCase(Locale.ROOT).strip();
    }

    @Transactional(readOnly = true)
    public TokenDto login(LoginDto dto) {
        Usuario usuario = repository.findByLogin(normalizarLogin(dto.login()))
                .orElseThrow(() -> new CredenciaisInvalidasException("Credenciais inválidas"));

        if (!usuario.isAtivo()) {
            throw new CredenciaisInvalidasException("Credenciais inválidas");
        }

        if (!passwordEncoder.matches(dto.senha(), usuario.getSenhaHash())) {
            throw new CredenciaisInvalidasException("Credenciais inválidas");
        }

        return gerarToken(usuario);

    }

    // A própria pessoa troca a senha (obrigatório quando a atual é provisória).
    // Devolve um token novo: o antigo ainda diz trocarSenha=true e continuaria
    // barrado nas outras rotas até vencer.
    @Transactional
    public TokenDto trocarSenha(UUID idUsuario, TrocaSenhaDto dto) {
        Usuario usuario = repository.findById(idUsuario)
                .orElseThrow(() -> new RecursoNaoEncontradoException("Usuário não encontrado."));

        // 422 e não 401: o front trata 401 como "sessão vencida" e mandaria para o login.
        if (!passwordEncoder.matches(dto.senhaAtual(), usuario.getSenhaHash())) {
            throw new RegraNegocioException("A senha atual está incorreta.");
        }
        if (dto.novaSenha().equals(dto.senhaAtual())) {
            throw new RegraNegocioException("A nova senha precisa ser diferente da atual.");
        }

        usuario.setSenhaHash(passwordEncoder.encode(dto.novaSenha()));
        usuario.setTrocarSenha(false);
        return gerarToken(usuario);
    }

    private TokenDto gerarToken(Usuario usuario) {
        Instant agora = Instant.now();
        Instant expiraEm = agora.plus(horasDeValidade, ChronoUnit.HOURS);

        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer("instituto-mais-transplantes")
                .issuedAt(agora)
                .expiresAt(expiraEm)
                .subject(usuario.getId().toString())
                .claim("nome", usuario.getNome())
                .claim(CLAIM_PERFIL, usuario.getPerfil().valor())
                .claim(CLAIM_TROCAR_SENHA, usuario.isTrocarSenha())
                .build();

        JwsHeader cabecalho = JwsHeader.with(MacAlgorithm.HS256).build();

        String token = jwtEncoder.encode(JwtEncoderParameters.from(cabecalho, claims)).getTokenValue();

        return new TokenDto(token, expiraEm);

    }

}
